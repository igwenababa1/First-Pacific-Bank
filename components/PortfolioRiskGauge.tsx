import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';

export const PortfolioRiskGauge: React.FC<{ holdings: any[] }> = ({ holdings }) => {
    const d3Container = useRef<SVGSVGElement | null>(null);

    useEffect(() => {
        if (holdings && d3Container.current) {
            // Very simple risk score calculation based on holding categories (mock logic)
            const riskScore = Math.min(100, Math.max(0, holdings.reduce((acc, h) => {
                if (String(h.category || '').includes('Crypto')) return acc + 25;
                if (String(h.category || '').includes('Equity')) return acc + 10;
                return acc + 2;
            }, 0) || 50));

            const isDark = document.documentElement.classList.contains('dark');
            const svg = d3.select(d3Container.current);
            svg.selectAll("*").remove();

            const width = 300;
            const height = 150;
            const margin = { top: 20, right: 20, bottom: 20, left: 20 };

            const radius = Math.min(width, height * 2) / 2 - margin.top;

            const g = svg.append("g")
                .attr("transform", `translate(${width / 2},${height})`);

            // Background arc
            const arc = d3.arc()
                .innerRadius(radius - 20)
                .outerRadius(radius)
                .startAngle(-Math.PI / 2)
                .endAngle(Math.PI / 2);

            g.append("path")
                .attr("d", arc as any)
                .style("fill", isDark ? "#334155" : "#e2e8f0"); // slate-700 or slate-200

            // Foreground arc
            const colorScale = d3.scaleLinear<string>()
                .domain([0, 50, 100])
                .range(["#10b981", "#f59e0b", "#f43f5e"]); // emerald to amber to rose

            const activeArc = d3.arc()
                .innerRadius(radius - 20)
                .outerRadius(radius)
                .startAngle(-Math.PI / 2)
                .endAngle(-Math.PI / 2 + (riskScore / 100) * Math.PI);

            g.append("path")
                .attr("d", activeArc as any)
                .style("fill", colorScale(riskScore));

            // Needle
            const angle = -Math.PI / 2 + (riskScore / 100) * Math.PI;
            const needleLen = radius - 30;
            const needleX = needleLen * Math.sin(angle);
            const needleY = -needleLen * Math.cos(angle);

            g.append("line")
                .attr("x1", 0)
                .attr("y1", 0)
                .attr("x2", needleX)
                .attr("y2", needleY)
                .attr("stroke", isDark ? "#ffffff" : "#0f172a")
                .attr("stroke-width", 2.5);

            g.append("circle")
                .attr("cx", 0)
                .attr("cy", 0)
                .attr("r", 5)
                .style("fill", isDark ? "#ffffff" : "#0f172a");

            g.append("text")
                .attr("x", 0)
                .attr("y", -20)
                .attr("text-anchor", "middle")
                .attr("fill", isDark ? "#ffffff" : "#0f172a")
                .attr("font-size", "24px")
                .attr("font-weight", "bold")
                .text(`${Math.round(riskScore)}`);

             g.append("text")
                .attr("x", 0)
                .attr("y", -5)
                .attr("text-anchor", "middle")
                .attr("fill", isDark ? "#94a3b8" : "#64748b")
                .attr("font-size", "10px")
                .attr("font-weight", "bold")
                .attr("letter-spacing", "0.1em")
                .text(`RISK FACTOR`);
        }
    }, [holdings]);

    return (
        <div className="flex flex-col items-center justify-center p-6 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-white/10 shadow-digital">
            <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-widest mb-4 text-center">Portfolio Risk Gauge</h3>
            <svg
                className="d3-component"
                width={300}
                height={150}
                ref={d3Container}
            />
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 font-mono text-center max-w-[240px]">Interactive D3 visualization mapping current asset allocation volatility.</p>
        </div>
    );
};
