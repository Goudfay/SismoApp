"""Figures 5 (spectra) and 6 (storey shears) of the paper, plotted with Matplotlib
from the SismoApp engine output.

Usage (from the repository root):
    node paper/figures/case_r5.js > paper/figures/case_r5.json
    node paper/figures/curves.js
    python paper/figures/figs.py
"""
import json
from pathlib import Path

import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

HERE = Path(__file__).resolve().parent
c = json.loads((HERE / 'curves.json').read_text())
r = json.loads((HERE / 'case_r5.json').read_text())
plt.rcParams.update({'font.size': 9, 'font.family': 'serif'})

fig, ax = plt.subplots(figsize=(4.6, 3.0))
for k, label, style in [('c03', 'RPA 99/2003 (zone III, S3)', '-'),
                        ('c24', 'RPA 2024 (zone VI, S3)', '--'),
                        ('ce', 'EC8 (ground C, type 1)', ':')]:
    ax.plot([p['T'] for p in c[k]], [p['Sa'] for p in c[k]], style, color='k', lw=1.3, label=label)
ax.axvline(0.453, color='0.5', lw=0.8)
ax.text(0.47, 0.255, 'T = 0.453 s', fontsize=8, color='0.3')
ax.set_xlabel('Period T (s)'); ax.set_ylabel('Design spectrum (g)')
ax.set_xlim(0, 3); ax.set_ylim(0, 0.3)
ax.legend(frameon=False, fontsize=8)
fig.tight_layout(); fig.savefig(HERE / 'fig_spectra.png', dpi=300)

fig, ax = plt.subplots(figsize=(3.6, 3.4))
for d, label, style, marker in [(r['rpa2003']['distX'], 'RPA 99/2003', '-', 'o'),
                                (r['rpa2024']['dist'], 'RPA 2024', '--', 's'),
                                (r['ec8']['dist'], 'EC8', ':', '^')]:
    xs, ys = [], []
    lows = [0] + d['hi'][:-1]
    for v, a, b in zip(d['Vk'], lows, d['hi']):
        xs += [v, v]; ys += [a, b]
    xs += [0]; ys += [d['hi'][-1]]
    ax.plot(xs, ys, style, color='k', lw=1.2, marker=marker, markevery=[1, 3, 5, 7, 9, 11], ms=3.5, label=label)
ax.set_xlabel('Storey shear $V_k$ (kN)'); ax.set_ylabel('Height (m)')
ax.set_xlim(0, 5600); ax.set_ylim(0, 19.5)
ax.legend(frameon=False, fontsize=8)
fig.tight_layout(); fig.savefig(HERE / 'fig_storey_shear.png', dpi=300)
print('fig_spectra.png, fig_storey_shear.png written')
