'use client';

import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';

interface AuditLog {
  id: number;
  action: string;
  adminName: string;
  adminUsername: string;
  createdAt: string;
  ipAddress: string;
  oldValues: any;
  newValues: any;
}

interface AuditLogModalProps {
  isOpen: boolean;
  onClose: () => void;
  entityType: string;
  entityId: string | number;
  title: string;
}

export default function AuditLogModal({
  isOpen,
  onClose,
  entityType,
  entityId,
  title,
}: AuditLogModalProps) {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isOpen) {
      fetchLogs();
    }
  }, [isOpen, entityType, entityId]);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/audit-logs?module=${entityType}&entityId=${entityId}`);
      const data = await res.json();
      if (data.success) {
        setLogs(data.data);
      }
    } catch (error) {
      console.error('Failed to fetch audit logs:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black bg-opacity-50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-4xl bg-white rounded-xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="p-6 border-b flex justify-between items-center bg-gray-50">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Lịch sử thay đổi</h2>
            <p className="text-sm text-gray-500">
              {title} (ID: {entityId})
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors text-2xl"
          >
            &times;
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="flex justify-center items-center h-40">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black"></div>
            </div>
          ) : logs.length === 0 ? (
            <div className="text-center py-10 text-gray-500 italic">
              Chưa có dữ liệu lịch sử cho mục này.
            </div>
          ) : (
            <div className="space-y-6">
              {logs.map((log) => (
                <div
                  key={log.id}
                  className="border-l-4 border-black pl-4 py-2 bg-gray-50 rounded-r-lg shadow-sm"
                >
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      {(() => {
                        const action = log.action.toUpperCase();
                        let colorClass = 'bg-gray-100 text-gray-600 border-gray-200';

                        if (action.includes('CREATE') || action.includes('ADD'))
                          colorClass = 'bg-emerald-50 text-emerald-700 border-emerald-100';
                        else if (
                          action.includes('UPDATE') ||
                          action.includes('PATCH') ||
                          action.includes('EDIT')
                        )
                          colorClass = 'bg-blue-50 text-blue-700 border-blue-100';
                        else if (action.includes('DELETE') || action.includes('REMOVE'))
                          colorClass = 'bg-red-50 text-red-700 border-red-100';
                        else if (action.includes('APPROVE') || action.includes('SUCCESS'))
                          colorClass = 'bg-green-50 text-green-700 border-green-100';
                        else if (
                          action.includes('REJECT') ||
                          action.includes('CANCEL') ||
                          action.includes('FAIL')
                        )
                          colorClass = 'bg-amber-50 text-amber-700 border-amber-100';

                        return (
                          <span
                            className={`font-bold uppercase text-[10px] tracking-widest px-2 py-0.5 border rounded-md mr-3 ${colorClass}`}
                          >
                            {log.action.replace(/_/g, ' ')}
                          </span>
                        );
                      })()}
                      <span className="text-sm font-medium text-gray-800">
                        Thực hiện bởi: <span className="text-black font-bold">{log.adminName}</span>
                      </span>
                    </div>
                    <span className="text-[11px] text-gray-400 font-mono">
                      {format(new Date(log.createdAt), 'dd/MM/yyyy HH:mm', { locale: vi })}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
                    {log.oldValues && (
                      <div className="text-xs bg-red-50 p-2 rounded border border-red-100">
                        <div className="font-bold text-red-600 mb-1 underline">Giá trị cũ:</div>
                        <pre className="whitespace-pre-wrap truncate max-h-40 overflow-y-auto">
                          {JSON.stringify(log.oldValues, null, 2)}
                        </pre>
                      </div>
                    )}
                    {log.newValues && (
                      <div className="text-xs bg-green-50 p-2 rounded border border-green-100">
                        <div className="font-bold text-green-600 mb-1 underline">Giá trị mới:</div>
                        <pre className="whitespace-pre-wrap truncate max-h-40 overflow-y-auto">
                          {JSON.stringify(log.newValues, null, 2)}
                        </pre>
                      </div>
                    )}
                  </div>

                  <div className="mt-2 text-[10px] text-gray-400">IP: {log.ipAddress}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t bg-gray-50 text-right">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-black text-white rounded-lg hover:bg-gray-800 transition-all font-medium shadow-md"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
