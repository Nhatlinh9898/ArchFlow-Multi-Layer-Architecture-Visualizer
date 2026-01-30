
export interface ArchNode {
  id: string;
  label: string;
  layer: string;
  type: 'service' | 'database' | 'frontend' | 'gateway' | 'worker' | 'cache' | 'external';
  description: string;
  x?: number;
  y?: number;
  fx?: number | null;
  fy?: number | null;
}

export interface ArchConnection {
  source: string;
  target: string;
  label: string;
}

export interface RadarScores {
  scalability: number;
  security: number;
  costEfficiency: number;
  reliability: number;
}

export interface AuditIssue {
  severity: 'low' | 'medium' | 'high';
  title: string;
  description: string;
  recommendation: string;
}

export interface ArchitectureData {
  title: string;
  layers: string[];
  nodes: ArchNode[];
  connections: ArchConnection[];
  radar?: RadarScores;
  audit?: AuditIssue[];
}

export interface ArchitectureHistory {
  id: string;
  timestamp: number;
  prompt: string;
  data: ArchitectureData;
}
