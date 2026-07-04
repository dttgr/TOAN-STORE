import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/utils/logger';

/**
 * API Securely generates SePay QR URL and proxies the image or redirects.
 * This hides the SEPAY_API_TOKEN from the client.
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const configuredAccountNumber = process.env.NEXT_PUBLIC_BANK_ACCOUNT_NUMBER;
    const configuredBank = process.env.NEXT_PUBLIC_BANK_ID;
    const configuredAccountName = process.env.NEXT_PUBLIC_BANK_ACCOUNT_NAME;

    if (!configuredAccountNumber || !configuredBank) {
      logger.error(
        'QR Generator Error: NEXT_PUBLIC_BANK_ACCOUNT_NUMBER and NEXT_PUBLIC_BANK_ID are required'
      );
      return new NextResponse('Bank transfer QR is not configured', { status: 503 });
    }

    const acc = configuredAccountNumber;
    const bank = configuredBank;
    const amount = searchParams.get('amount')?.trim();
    const des = searchParams.get('des')?.trim();
    const accountName = configuredAccountName;

    if (!acc || !bank || !amount || !des) {
      return new NextResponse('Missing parameters', { status: 400 });
    }

    if (!/^[A-Za-z0-9]{4,40}$/.test(acc)) {
      return new NextResponse('Invalid account number', { status: 400 });
    }

    if (!/^[A-Za-z0-9_-]{2,30}$/.test(bank)) {
      return new NextResponse('Invalid bank code', { status: 400 });
    }

    const parsedAmount = Number(amount);
    if (!Number.isInteger(parsedAmount) || parsedAmount <= 0 || parsedAmount > 1_000_000_000) {
      return new NextResponse('Invalid amount', { status: 400 });
    }

    if (des.length > 100) {
      return new NextResponse('Invalid description', { status: 400 });
    }

    const api_key = process.env.SEPAY_API_TOKEN;

    const params = new URLSearchParams({
      acc,
      bank,
      amount: String(parsedAmount),
      des,
    });

    if (accountName) {
      params.set('accountName', accountName.slice(0, 120));
    }

    if (api_key) {
      params.set('api_key', api_key);
    }

    const sepayUrl = `https://qr.sepay.vn/img?${params.toString()}`;

    // Fetch the image from SePay on the server side to completely hide the API key.
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);
    const response = await fetch(sepayUrl, { signal: controller.signal }).finally(() =>
      clearTimeout(timeoutId)
    );

    if (!response.ok) {
      throw new Error(`SePay API responded with status: ${response.status}`);
    }

    // Get the image buffer
    const arrayBuffer = await response.arrayBuffer();

    // Return the image directly to the client
    return new NextResponse(arrayBuffer, {
      status: 200,
      headers: {
        'Content-Type': response.headers.get('Content-Type') || 'image/png',
        'Cache-Control': 'public, max-age=60',
      },
    });
  } catch (error) {
    logger.error({ err: error }, 'QR Generator Error');
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}
