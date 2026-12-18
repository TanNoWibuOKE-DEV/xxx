import { useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  Clock3,
  Download,
  Globe,
  Monitor,
  MousePointerClick,
  RefreshCw,
  TrendingUp,
  Users
} from 'lucide-react';
import { api, dateTime, getAuthToken, resolveApiUrl } from '../api';

type AnalyticsPayload = {
  range: string;
  overview: {
    totalPageViews: number;
    uniqueVisitors: number;
    totalSessions: number;
    avgPagesPerSession: number;
    bounceRate: number;
    avgLoadTimeMs: number;
    activeNow: number;
    conversionEvents: number;
    conversionRate: number;
  };
  dailySeries: { day: string; views: number; visitors: number; events: number }[];
  topPages: { path: string; views: number; visitors: number }[];
  topServices: { path: string; views: number; visitors: number }[];
  referrers: { name: string; count: number }[];
  campaigns: { source: string; medium: string; campaign: string; count: number }[];
  devices: { name: string; count: number }[];
  browsers: { name: string; count: number }[];
  operatingSystems: { name: string; count: number }[];
  languages: { name: string; count: number }[];
  countries: { name: string; count: number }[];
  topEvents: { name: string; count: number }[];
  funnel: {
    pageViews: number;
    serviceViews: number;
    estimatorUsed: number;
    bookingStarted: number;
    ordersCreated: number;
    contactSubmits: number;
  };
  recentEvents: {
    id: string;
    event_type: string;
    event_name: string;
    path: string;
    page_title?: string | null;
    referrer_host?: string | null;
    utm_source?: string | null;
    device_type: string;
    browser: string;
    os: string;
    screen_res?: string | null;
    language?: string | null;
    country?: string | null;
    duration_ms?: number | null;
    created_at: string;
  }[];
};

const rangeLabels: Record<string, string> = {
  '24h': '24 giờ',
  '7d': '7 ngày',
  '30d': '30 ngày',
  all: 'Toàn thời gian'
};

function BreakdownList({
  title,
  kicker,
  items,
  unit = ''
}: {
  title: string;
  kicker: string;
  items: { name: string; count: number }[];
  unit?: string;
}) {
  const max = Math.max(1, ...items.map(x => x.count));
  return (
    <section className="dash-panel">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">{kicker}</span>
          <h2>{title}</h2>
        </div>
      </div>
      {items.length ? (
        items.map(item => (
          <div className="bar-row" key={item.name}>
            <span title={item.name} style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {item.name}
            </span>
            <div>
              <i style={{ width: `${Math.max(8, (100 * item.count) / max)}%` }} />
            </div>
            <b>
              {item.count}
              {unit}
            </b>
          </div>
        ))
      ) : (
        <div className="quiet-empty">
          <p>Chưa có dữ liệu trong khoảng thời gian này.</p>
        </div>
      )}
    </section>
  );
}

export function AdminAnalytics({ onFlash }: { onFlash?: (msg: string) => void }) {
  const [range, setRange] = useState<'24h' | '7d' | '30d' | 'all'>('7d');
  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function load(selectedRange = range) {
    setLoading(true);
    setError('');
    try {
      const res = await api<AnalyticsPayload>(`/api/admin/analytics?range=${selectedRange}`);
      setData(res);
    } catch (e: any) {
      setError(e.message || 'Không thể tải dữ liệu phân tích truy cập.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load(range);
  }, [range]);

  async function exportCsv() {
    try {
      const token = getAuthToken();
      const res = await fetch(resolveApiUrl(`/api/admin/analytics/export?range=${range}`), {
        credentials: 'include',
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      if (!res.ok) throw new Error('Xuất CSV thất bại.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `vantanthedev-analytics-${range}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      onFlash?.('Đã xuất báo cáo Analytics CSV.');
    } catch (e: any) {
      setError(e.message || 'Không thể xuất file CSV.');
    }
  }

  const ov = data?.overview;
  const maxDaily = Math.max(1, ...(data?.dailySeries || []).map(d => d.views));

  const funnelSteps = data
    ? [
        { label: 'Tổng lượt xem trang', count: data.funnel.pageViews },
        { label: 'Xem chi tiết dịch vụ', count: data.funnel.serviceViews },
        { label: 'Dùng công cụ ước tính', count: data.funnel.estimatorUsed },
        { label: 'Mở quy trình đặt dịch vụ', count: data.funnel.bookingStarted },
        {
          label: 'Chuyển đổi (Đơn hàng + Liên hệ)',
          count: data.funnel.ordersCreated + data.funnel.contactSubmits
        }
      ]
    : [];
  const maxFunnel = Math.max(1, ...funnelSteps.map(f => f.count));

  const gaEnabled = Boolean((import.meta as any).env?.VITE_GA_MEASUREMENT_ID);
  const vercelEnabled = String((import.meta as any).env?.VITE_ENABLE_VERCEL_ANALYTICS || '') === 'true';
  const umamiEnabled = Boolean((import.meta as any).env?.VITE_UMAMI_WEBSITE_ID);

  return (
    <div className="dashboard-content">
      <div className="dashboard-heading">
        <div>
          <span className="eyebrow">TELEMETRY & TRAFFIC / WEB ANALYTICS</span>
          <h1>Phân tích truy cập & hành vi người dùng</h1>
          <p>
            Theo dõi lượt xem, người dùng duy nhất, nguồn truy cập, thiết bị, hiệu năng tải trang và phễu chuyển đổi theo thời gian thực.
          </p>
        </div>
        <div className="analytics-toolbar">
          {ov && (
            <span className="analytics-live-pill" title="Số khách truy cập trong 5 phút gần nhất">
              <i /> {ov.activeNow} đang truy cập
            </span>
          )}
          <div className="analytics-range-group">
            {(['24h', '7d', '30d', 'all'] as const).map(r => (
              <button
                key={r}
                type="button"
                className={`filter-chip ${range === r ? 'active' : ''}`}
                onClick={() => setRange(r)}
              >
                {rangeLabels[r]}
              </button>
            ))}
          </div>
          <button type="button" className="button button-small button-quiet" onClick={() => load(range)}>
            <RefreshCw size={13} /> Làm mới
          </button>
          <button type="button" className="button button-small button-bright" onClick={exportCsv}>
            <Download size={13} /> Xuất CSV
          </button>
        </div>
      </div>

      <div className="analytics-integrations-strip">
        <span>
          <Activity size={13} /> First-Party SQLite Engine: <b className="status-ok">Đang hoạt động</b>
        </span>
        <span>
          <Globe size={13} /> Google Analytics 4: <b>{gaEnabled ? 'Đã kết nối' : 'Chưa cấu hình (VITE_GA_MEASUREMENT_ID)'}</b>
        </span>
        <span>
          <TrendingUp size={13} /> Vercel Web Analytics: <b>{vercelEnabled ? 'Đã bật' : 'Tùy chọn (VITE_ENABLE_VERCEL_ANALYTICS)'}</b>
        </span>
        {umamiEnabled && (
          <span>
            <BarChart3 size={13} /> Umami Analytics: <b className="status-ok">Đã kết nối</b>
          </span>
        )}
      </div>

      {error && <div className="form-error" style={{ marginBottom: 16 }}>{error}</div>}

      {loading && !data ? (
        <div className="loading-row">Đang tổng hợp dữ liệu truy cập…</div>
      ) : data && ov ? (
        <>
          <div className="dash-metrics analytics-kpis">
            <div className="metric-card">
              <span>Tổng lượt xem trang</span>
              <b>{ov.totalPageViews.toLocaleString('vi-VN')}</b>
              <small>trung bình {ov.avgPagesPerSession} trang / phiên</small>
            </div>
            <div className="metric-card">
              <span>Khách truy cập duy nhất</span>
              <b>{ov.uniqueVisitors.toLocaleString('vi-VN')}</b>
              <small>ẩn danh qua SHA-256 (không lưu PII)</small>
            </div>
            <div className="metric-card">
              <span>Tổng phiên truy cập</span>
              <b>{ov.totalSessions.toLocaleString('vi-VN')}</b>
              <small>tỷ lệ thoát {ov.bounceRate}%</small>
            </div>
            <div className="metric-card">
              <span>Tốc độ tải trang TB</span>
              <b>{ov.avgLoadTimeMs ? `${ov.avgLoadTimeMs} ms` : '—'}</b>
              <small>đo thực tế từ Navigation Timing</small>
            </div>
            <div className="metric-card">
              <span>Chuyển đổi (Đơn & Lead)</span>
              <b>{ov.conversionEvents.toLocaleString('vi-VN')}</b>
              <small>tỷ lệ chuyển đổi {ov.conversionRate}% / phiên</small>
            </div>
            <div className="metric-card">
              <span>Đang hoạt động (5 phút)</span>
              <b style={{ color: '#60d3a2' }}>{ov.activeNow}</b>
              <small>khách đang duyệt website</small>
            </div>
          </div>

          <div className="admin-analytics" style={{ marginTop: 16 }}>
            <section className="dash-panel">
              <div className="panel-heading">
                <div>
                  <span className="eyebrow">LƯU LƯỢNG THEO NGÀY ({rangeLabels[range].toUpperCase()})</span>
                  <h2>Biểu đồ lượt xem & khách truy cập</h2>
                </div>
                <BarChart3 size={16} />
              </div>
              {data.dailySeries.length ? (
                <div className="analytics-chart">
                  {data.dailySeries.map(d => {
                    const heightPct = Math.max(8, Math.round((d.views / maxDaily) * 100));
                    return (
                      <div
                        className="analytics-bar-col"
                        key={d.day}
                        title={`${d.day}: ${d.views} lượt xem · ${d.visitors} khách · ${d.events} tương tác`}
                      >
                        <span className="analytics-bar-val">{d.views}</span>
                        <div className="analytics-bar-track">
                          <i style={{ height: `${heightPct}%` }} />
                        </div>
                        <small>{d.day.slice(5)}</small>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="quiet-empty">
                  <p>Chưa có dữ liệu biểu đồ theo ngày.</p>
                </div>
              )}
            </section>

            <section className="dash-panel">
              <div className="panel-heading">
                <div>
                  <span className="eyebrow">PHỄU CHUYỂN ĐỔI (CONVERSION FUNNEL)</span>
                  <h2>Hành trình khách hàng</h2>
                </div>
                <MousePointerClick size={16} />
              </div>
              {funnelSteps.map(step => (
                <div className="bar-row" key={step.label}>
                  <span>{step.label}</span>
                  <div>
                    <i style={{ width: `${Math.max(step.count > 0 ? 8 : 0, (100 * step.count) / maxFunnel)}%` }} />
                  </div>
                  <b>{step.count}</b>
                </div>
              ))}
            </section>
          </div>

          <div className="analytics-grid-2">
            <section className="dash-panel">
              <div className="panel-heading">
                <div>
                  <span className="eyebrow">TOP PAGES</span>
                  <h2>Trang được xem nhiều nhất</h2>
                </div>
              </div>
              {data.topPages.length ? (
                data.topPages.map(p => (
                  <div className="pipeline-row" key={p.path}>
                    <span className="analytics-path" title={p.path}>{p.path}</span>
                    <b>
                      {p.views} lượt <small style={{ color: '#838e9c', fontWeight: 400 }}>({p.visitors} khách)</small>
                    </b>
                  </div>
                ))
              ) : (
                <div className="quiet-empty"><p>Chưa có dữ liệu trang.</p></div>
              )}
            </section>

            <section className="dash-panel">
              <div className="panel-heading">
                <div>
                  <span className="eyebrow">SERVICE INTEREST</span>
                  <h2>Dịch vụ được quan tâm nhất</h2>
                </div>
              </div>
              {data.topServices.length ? (
                data.topServices.map(s => (
                  <div className="pipeline-row" key={s.path}>
                    <span className="analytics-path">{s.path}</span>
                    <b>
                      {s.views} lượt <small style={{ color: '#838e9c', fontWeight: 400 }}>({s.visitors} khách)</small>
                    </b>
                  </div>
                ))
              ) : (
                <div className="quiet-empty"><p>Chưa có lượt xem chi tiết dịch vụ.</p></div>
              )}
            </section>
          </div>

          <div className="analytics-grid-3">
            <BreakdownList title="Nguồn truy cập (Referrer)" kicker="ACQUISITION" items={data.referrers} />
            <BreakdownList title="Thiết bị truy cập" kicker="DEVICES" items={data.devices} />
            <BreakdownList title="Trình duyệt & Hệ điều hành" kicker="BROWSERS" items={data.browsers} />
          </div>

          <div className="analytics-grid-3">
            <BreakdownList title="Hệ điều hành (OS)" kicker="PLATFORMS" items={data.operatingSystems} />
            <BreakdownList title="Ngôn ngữ & Khu vực" kicker="LOCALE" items={data.languages} />
            <BreakdownList title="Sự kiện tương tác (Events)" kicker="ENGAGEMENT" items={data.topEvents} />
          </div>

          {data.campaigns.length > 0 && (
            <section className="dash-panel" style={{ marginTop: 16 }}>
              <div className="panel-heading">
                <div>
                  <span className="eyebrow">UTM CAMPAIGNS</span>
                  <h2>Chiến dịch & Liên kết theo dõi</h2>
                </div>
              </div>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>UTM Source</th>
                      <th>UTM Medium</th>
                      <th>UTM Campaign</th>
                      <th>Lượt ghi nhận</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.campaigns.map((c, idx) => (
                      <tr key={idx}>
                        <td><b>{c.source}</b></td>
                        <td>{c.medium}</td>
                        <td>{c.campaign}</td>
                        <td style={{ fontFamily: 'var(--mono)' }}>{c.count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          <section className="dash-panel" style={{ marginTop: 16 }}>
            <div className="panel-heading">
              <div>
                <span className="eyebrow">REAL-TIME STREAM</span>
                <h2>Hoạt động truy cập gần đây ({data.recentEvents.length})</h2>
              </div>
              <div style={{ display: 'flex', gap: 12, color: '#8c97a4', fontSize: 12 }}>
                <span><Users size={13} style={{ verticalAlign: -2 }} /> Ẩn danh hóa IP</span>
                <span><Monitor size={13} style={{ verticalAlign: -2 }} /> Thiết bị & OS</span>
                <span><Clock3 size={13} style={{ verticalAlign: -2 }} /> Thời gian thực</span>
              </div>
            </div>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Thời gian</th>
                    <th>Loại / Sự kiện</th>
                    <th>Đường dẫn</th>
                    <th>Nguồn / UTM</th>
                    <th>Thiết bị / Trình duyệt</th>
                    <th>Màn hình / Ngôn ngữ</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentEvents.map(ev => (
                    <tr key={ev.id}>
                      <td style={{ color: '#94a3b8', whiteSpace: 'nowrap' }}>{dateTime(ev.created_at)}</td>
                      <td>
                        <span className={`badge-tag ${ev.event_type === 'event' ? 'badge-active' : ''}`}>
                          {ev.event_name}
                        </span>
                      </td>
                      <td style={{ fontFamily: 'var(--mono)', fontSize: 11 }}>{ev.path}</td>
                      <td style={{ color: '#94a3b8', fontSize: 12 }}>
                        {ev.utm_source ? `utm:${ev.utm_source}` : ev.referrer_host || 'Direct'}
                      </td>
                      <td style={{ fontSize: 12 }}>
                        {ev.device_type} · {ev.browser} ({ev.os})
                      </td>
                      <td style={{ fontFamily: 'var(--mono)', fontSize: 11, color: '#8c97a4' }}>
                        {ev.screen_res || '—'} · {ev.language || '—'}
                        {ev.duration_ms ? ` · ${ev.duration_ms}ms` : ''}
                      </td>
                    </tr>
                  ))}
                  {!data.recentEvents.length && (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', color: '#8c97a4', padding: 24 }}>
                        Chưa ghi nhận lượt truy cập nào trong khoảng thời gian đã chọn.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : null}
    </div>
  );
}
