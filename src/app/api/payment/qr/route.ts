import { NextRequest, NextResponse } from 'next/server';

/**
 * API Securely generates SePay QR URL and proxies the image or redirects.
 * This hides the SEPAY_API_TOKEN from the client.
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const acc = searchParams.get('acc');
    const bank = searchParams.get('bank');
    const amount = searchParams.get('amount');
    const des = searchParams.get('des');
    const accountName = searchParams.get('accountName');

    if (!acc || !bank || !amount) {
      return new NextResponse('Missing parameters', { status: 400 });
    }

    const api_key = process.env.SEPAY_API_TOKEN;

    // Construct the actual SePay URL
    const sepayUrl = `https://qr.sepay.vn/img?acc=${acc}&bank=${bank}&amount=${amount}&des=${encodeURIComponent(des || '')}&accountName=${encodeURIComponent(accountName || '')}&api_key=${api_key}`;

    // Fetch the image from SePay on the server side to completely hide the API key
    const response = await fetch(sepayUrl);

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
    console.error('QR Generator Error:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}
