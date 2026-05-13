import React from 'react';

interface TableSkeletonProps {
  columns?: number;
  rows?: number;
}

export default function TableSkeleton({ columns = 5, rows = 5 }: TableSkeletonProps) {
  return (
    <div className="w-full animate-pulse bg-white">
      {/* Table Header Skeleton */}
      <div className="w-full flex items-center border-b border-gray-200 bg-gray-50 px-6 py-3">
        {Array.from({ length: columns }).map((_, i) => (
          <div
            key={`header-${i}`}
            className="flex-1 h-4 bg-gray-200 rounded mx-2 max-w-[120px]"
          ></div>
        ))}
      </div>

      {/* Table Body Rows Skeleton */}
      <div className="divide-y divide-gray-100">
        {Array.from({ length: rows }).map((_, rowIndex) => (
          <div key={`row-${rowIndex}`} className="flex items-center px-6 py-5">
            {Array.from({ length: columns }).map((_, colIndex) => (
              <div
                key={`cell-${rowIndex}-${colIndex}`}
                className={`flex-1 h-4 bg-gray-100 rounded mx-2 ${
                  colIndex === 0
                    ? 'max-w-[200px]'
                    : colIndex === columns - 1
                      ? 'max-w-[80px]'
                      : 'max-w-[150px]'
                }`}
              ></div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
