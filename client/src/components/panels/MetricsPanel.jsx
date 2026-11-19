import React, { useMemo } from "react";

const MetricsPanel = ({
  nodes = [],
  selectedNode = null,
}) => {
  // Compute overview metrics from nodes
  const metrics = useMemo(() => {
    const totalFunctions = nodes.filter((n) => n.type === "function").length;
    const totalClasses = nodes.filter((n) => n.type === "class").length;
    const totalFiles = nodes.filter((n) => n.type === "file").length;

    return {
      totalFunctions,
      totalClasses,
      totalFiles,
    };
  }, [nodes]);

  return (
    <aside className="w-[280px] h-full flex-shrink-0 bg-[#161b22] border-l border-[#30363d] flex flex-col text-[#e6edf3] select-none z-10 overflow-hidden">
      {/* Panel Header */}
      <div className="h-12 px-4 border-b border-[#30363d] flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-2">
          <svg
            className="w-4 h-4 text-[#58a6ff]"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
            />
          </svg>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#e6edf3]">
            Metrics
          </span>
        </div>
        <span className="text-[11px] text-[#8b949e] font-mono">
          {nodes.length} nodes
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {/* Section: Overview Cards */}
        <div>
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#8b949e] mb-2.5">
            Overview
          </h3>
          <div className="grid grid-cols-3 gap-2">
            {/* Functions Card */}
            <div className="bg-[#0d1117] border border-[#30363d] rounded-lg p-2.5 text-center">
              <div className="text-base font-bold text-[#3fb950]">
                {metrics.totalFunctions}
              </div>
              <div className="text-[10px] text-[#8b949e] mt-0.5">Functions</div>
            </div>

            {/* Classes Card */}
            <div className="bg-[#0d1117] border border-[#30363d] rounded-lg p-2.5 text-center">
              <div className="text-base font-bold text-[#a371f7]">
                {metrics.totalClasses}
              </div>
              <div className="text-[10px] text-[#8b949e] mt-0.5">Classes</div>
            </div>

            {/* Files Card */}
            <div className="bg-[#0d1117] border border-[#30363d] rounded-lg p-2.5 text-center">
              <div className="text-base font-bold text-[#58a6ff]">
                {metrics.totalFiles}
              </div>
              <div className="text-[10px] text-[#8b949e] mt-0.5">Files</div>
            </div>
          </div>
        </div>

        {/* Section: Selected Node Details (if any) */}
        {selectedNode && (
          <div>
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#8b949e] mb-2">
              Selected Node
            </h3>
            <div className="bg-[#0d1117] border border-[#30363d] rounded-lg p-3 space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#8b949e]">Type:</span>
                <span className="font-semibold uppercase text-[10px] px-1.5 py-0.5 rounded bg-[#21262d]">
                  {selectedNode.data?.type || selectedNode.type}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#8b949e]">Name:</span>
                <span className="font-mono font-medium text-[#e6edf3] truncate max-w-[150px]">
                  {selectedNode.data?.label}
                </span>
              </div>
              {selectedNode.data?.filePath && (
                <div className="text-[11px] text-[#8b949e] truncate pt-1 border-t border-[#21262d]">
                  {selectedNode.data.filePath}
                </div>
              )}
              {selectedNode.data?.lineStart !== undefined && (
                <div className="text-[11px] text-[#8b949e]">
                  Lines: L{selectedNode.data.lineStart} - L{selectedNode.data.lineEnd}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};

export default MetricsPanel;
