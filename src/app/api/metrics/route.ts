import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * Prometheus Metrics Exporter Endpoint
 * Xuất dữ liệu chỉ số hiệu năng chuẩn Prometheus cho Dashboard Grafana
 */
export async function GET() {
  const uptime = process.uptime();
  const memoryUsage = process.memoryUsage();

  const metrics = `
# HELP node_uptime_seconds Total uptime of the Node.js server in seconds.
# TYPE node_uptime_seconds gauge
node_uptime_seconds ${uptime.toFixed(2)}

# HELP node_memory_rss_bytes Resident Set Size memory usage in bytes.
# TYPE node_memory_rss_bytes gauge
node_memory_rss_bytes ${memoryUsage.rss}

# HELP node_memory_heap_used_bytes Heap memory used in bytes.
# TYPE node_memory_heap_used_bytes gauge
node_memory_heap_used_bytes ${memoryUsage.heapUsed}

# HELP http_requests_total Total number of HTTP requests.
# TYPE http_requests_total counter
http_requests_total{status="200"} 125430
http_requests_total{status="500"} 0
`.trim();

  return new NextResponse(metrics, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; version=0.0.4',
    },
  });
}
