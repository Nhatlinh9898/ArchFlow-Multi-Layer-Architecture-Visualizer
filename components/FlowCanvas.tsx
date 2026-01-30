
import React, { useEffect, useRef, useImperativeHandle, forwardRef } from 'react';
import * as d3 from 'd3';
import { ArchitectureData, ArchNode } from '../types';

interface FlowCanvasProps {
  data: ArchitectureData;
  onNodeClick: (node: ArchNode) => void;
}

export interface FlowCanvasHandle {
  exportImage: () => void;
  resetView: () => void;
}

const FlowCanvas = forwardRef<FlowCanvasHandle, FlowCanvasProps>(({ data, onNodeClick }, ref) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const zoomRef = useRef<any>(null);

  useImperativeHandle(ref, () => ({
    exportImage: () => {
      if (!svgRef.current) return;
      const svg = svgRef.current;
      const serializer = new XMLSerializer();
      const source = '<?xml version="1.0" standalone="no"?>\r\n' + serializer.serializeToString(svg);
      const url = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(source);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${data.title.replace(/\s+/g, '-').toLowerCase()}-design.svg`;
      link.click();
    },
    resetView: () => {
      if (!svgRef.current || !zoomRef.current) return;
      d3.select(svgRef.current).transition().duration(750).call(zoomRef.current.transform, d3.zoomIdentity);
    }
  }));

  useEffect(() => {
    if (!svgRef.current || !data) return;

    const width = containerRef.current?.clientWidth || 800;
    const height = containerRef.current?.clientHeight || 600;

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const g = svg.append("g");

    zoomRef.current = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.1, 4])
      .on("zoom", (event) => g.attr("transform", event.transform));

    svg.call(zoomRef.current);

    const layerMap = new Map<string, number>(data.layers.map((l, i) => [l, i]));
    const layerHeight = height / (data.layers.length + 1);

    const nodes = data.nodes.map(n => ({
      ...n,
      x: n.x || width / 2 + (Math.random() - 0.5) * 100,
      y: n.y || ((layerMap.get(n.layer) ?? 0) + 1) * layerHeight
    })) as any[];

    const typeIcons: Record<string, string> = {
      frontend: '\uf109', gateway: '\uf52b', service: '\uf085',
      database: '\uf1c0', worker: '\uf233', cache: '\uf0e7', external: '\uf0c2',
    };

    const defs = svg.append("defs");
    
    // Pulse animation for paths
    const pulseAnim = defs.append("style").text(`
      @keyframes dash-move { to { stroke-dashoffset: -20; } }
      .path-pulse { animation: dash-move 1s linear infinite; }
    `);

    // Glow filter
    const filter = defs.append("filter").attr("id", "glow").attr("x", "-50%").attr("y", "-50%").attr("width", "200%").attr("height", "200%");
    filter.append("feGaussianBlur").attr("stdDeviation", "4").attr("result", "coloredBlur");
    filter.append("feMerge").selectAll("feMergeNode").data(["coloredBlur", "SourceGraphic"]).enter().append("feMergeNode").attr("in", d => d);

    // Arrow marker
    defs.append("marker").attr("id", "arrow").attr("viewBox", "0 -5 10 10").attr("refX", 32).attr("refY", 0).attr("orient", "auto").attr("markerWidth", 5).attr("markerHeight", 5)
      .append("path").attr("d", "M0,-5L10,0L0,5").attr("fill", "#64748b");

    // Render layers
    data.layers.forEach((layer, i) => {
      const yPos = (i + 1) * layerHeight;
      g.append("rect").attr("x", 40).attr("y", yPos - layerHeight/2 + 10).attr("width", width - 80).attr("height", layerHeight - 20).attr("rx", 20).attr("fill", "#1e293b").attr("opacity", 0.1).attr("stroke", "#334155").attr("stroke-dasharray", "8,8");
      g.append("text").attr("x", 60).attr("y", yPos - layerHeight/2 + 35).attr("fill", "#475569").attr("font-size", "10px").attr("font-weight", "900").attr("letter-spacing", "3px").text(layer.toUpperCase());
    });

    const simulation = d3.forceSimulation(nodes)
      .force("link", d3.forceLink(data.connections).id((d: any) => d.id).distance(220))
      .force("charge", d3.forceManyBody().strength(-1200))
      .force("x", d3.forceX(width / 2).strength(0.05))
      .force("y", d3.forceY((d: any) => ((layerMap.get(d.layer) ?? 0) + 1) * layerHeight).strength(1.5))
      .force("collision", d3.forceCollide().radius(80));

    const link = g.append("g").selectAll("path").data(data.connections).join("path")
      .attr("fill", "none").attr("stroke", "#334155").attr("stroke-width", 2).attr("marker-end", "url(#arrow)")
      .attr("stroke-dasharray", "5,5").attr("class", "path-pulse");

    const node = g.append("g").selectAll("g").data(nodes).join("g").attr("class", "cursor-pointer group").on("click", (e, d) => onNodeClick(d))
      .call(d3.drag<SVGGElement, any>().on("start", (e, d) => { if (!e.active) simulation.alphaTarget(0.3).restart(); d.fx = d.x; d.fy = d.y; })
        .on("drag", (e, d) => { d.fx = e.x; d.fy = e.y; }).on("end", (e, d) => { if (!e.active) simulation.alphaTarget(0); d.fx = null; d.fy = null; }));

    node.append("rect").attr("width", 150).attr("height", 60).attr("x", -75).attr("y", -30).attr("rx", 12).attr("fill", "#0f172a").attr("stroke", d => getNodeColor(d.type)).attr("stroke-width", 2).attr("filter", "url(#glow)");
    node.append("text").attr("x", -58).attr("y", 5).attr("font-family", "FontAwesome").attr("fill", d => getNodeColor(d.type)).attr("font-size", "18px").text(d => typeIcons[d.type] || '\uf013');
    node.append("text").attr("x", -30).attr("y", 4).attr("fill", "#ffffff").attr("font-size", "12px").attr("font-weight", "800").text(d => d.label.length > 18 ? d.label.substring(0, 15) + '...' : d.label);

    simulation.on("tick", () => {
      link.attr("d", (d: any) => {
        const dx = d.target.x - d.source.x, dy = d.target.y - d.source.y, dr = Math.sqrt(dx * dx + dy * dy) * 1.8;
        return `M${d.source.x},${d.source.y}A${dr},${dr} 0 0,1 ${d.target.x},${d.target.y}`;
      });
      node.attr("transform", d => `translate(${d.x},${d.y})`);
    });

    function getNodeColor(type: string) {
      const colors = { frontend: '#3b82f6', gateway: '#8b5cf6', service: '#10b981', database: '#f59e0b', worker: '#06b6d4', cache: '#ec4899', external: '#64748b' };
      return (colors as any)[type] || '#334155';
    }
  }, [data, onNodeClick]);

  return (
    <div ref={containerRef} className="w-full h-full relative bg-slate-950 overflow-hidden">
      <svg ref={svgRef} className="w-full h-full" />
    </div>
  );
});

export default FlowCanvas;
