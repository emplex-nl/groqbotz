'use client';

import { Baby, Briefcase, Bug, Lightbulb, Code, FileText, FlaskConical, GraduationCap, Languages, Link, ListChecks, ListOrdered, Mail, MessageCircleQuestion, Plug, Ruler, Scale, ScanSearch, Scissors, ShieldCheck, Smile, Sparkles, Table, Target } from 'lucide-react';
import { useState } from 'react';

const LUCIDE = { Baby, Briefcase, Bug, Lightbulb, Code, FileText, FlaskConical, GraduationCap, Languages, Link, ListChecks, ListOrdered, Mail, MessageCircleQuestion, Ruler, Scale, ScanSearch, Scissors, ShieldCheck, Smile, Table, Target };

// Icon of a skill or MCP server. "logo:<domain>" shows that service's own icon, "lucide:<Name>" a line icon;
// anything else (older rows, own add-ons, a logo that fails to load) gets a generic one. No emoji.
export function AddonIcon({ icon = '', kind, size = 40 }) {
  const [broken, setBroken] = useState(false);
  const [type, value] = String(icon).split(/:(.*)/);
  const box = { width: size, height: size };
  if (type === 'logo' && value && !broken) {
    return <span className="aic logo" style={box}><img src={/^g\/[a-z0-9_]+$/.test(value) ? `https://www.gstatic.com/images/branding/product/2x/${value.slice(2)}_96dp.png` : `https://www.google.com/s2/favicons?domain=${encodeURIComponent(value)}&sz=128`} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} /></span>;
  }
  const Icon = (type === 'lucide' && LUCIDE[value]) || (kind === 'mcp' || type === 'logo' ? Plug : Sparkles);
  return <span className="aic" style={box}><Icon size={Math.round(size * 0.5)} strokeWidth={1.8} /></span>;
}
