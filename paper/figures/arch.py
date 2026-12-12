"""Figure 1 of the paper: architecture diagram, drawn with Matplotlib.
Usage (from the repository root):  python paper/figures/arch.py
"""
import matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch
plt.rcParams.update({'font.family':'serif','font.size':8.5})
fig,ax=plt.subplots(figsize=(7.2,4.4)); ax.set_xlim(0,104); ax.set_ylim(0,64); ax.axis('off')
def box(x,y,w,h,title,body,fc):
    ax.add_patch(FancyBboxPatch((x,y),w,h,boxstyle='round,pad=0.3,rounding_size=1.2',fc=fc,ec='0.25',lw=0.9))
    ax.text(x+w/2,y+h-1.6,title,ha='center',va='top',fontweight='bold',fontsize=8.5)
    ax.text(x+w/2,y+h-5.4,body,ha='center',va='top',fontsize=7.4,linespacing=1.35)
def arrow(x1,y1,x2,y2,style='-|>'):
    ax.annotate('',xy=(x2,y2),xytext=(x1,y1),arrowprops=dict(arrowstyle=style,color='0.25',lw=0.9,shrinkA=0,shrinkB=0))
def label(x,y,t,ha='left'): ax.text(x,y,t,fontsize=7,style='italic',color='0.3',ha=ha,va='center')
ax.add_patch(FancyBboxPatch((1,1),69,61,boxstyle='round,pad=0.3,rounding_size=1.5',fc='none',ec='0.55',lw=0.8,ls='--'))
ax.text(2.5,60.6,'Browser: src/index.html, no server, works offline',fontsize=7.3,color='0.35',style='italic',va='center')
box(4,42,63,15,'Interface (app.js, report.js, i18n)',
    'inputs, regularity, storey table (pasted from Excel or ETABS)\ncharts, three-code comparison, CSV export\nprintable calculation note, French / English','#dbe6f4')
box(4,21.5,44,14.5,'Code engines (pure functions)','rpa.js (RPA 99/2003), rpa2024.js, ec8.js\nperiod, spectrum, $V$ or $F_b$, code checks','#fde9c9')
box(51,21.5,16,14.5,'storeys.js',r'code-agnostic:'+'\n'+r'$F_i$, $V_k$, drifts,'+'\n'+r'P-$\Delta$, joint, torsion','#fde9c9')
box(4,3.5,63,11.5,'Code data tables','data.js (RPA 99/2003), data-2024.js (zoning by commune, Annex A),\ndata-ec8.js (EN 1998-1 recommended values)','#e3efdc')
box(78,42,24,15,'Project files','.json (Save / Open)\nexamples/R5_Tipaza.json\nCSV, PDF note','#eeeeee')
box(78,21.5,24,14.5,'Node.js','tests/*.test.js:\n44 tests on the\nsame engine files','#eeeeee')
arrow(26,41.7,26,36.3); label(27,39,'calls')
arrow(59,41.7,59,36.3)
arrow(48.2,28.7,50.7,28.7)
arrow(26,21.2,26,15.3); label(27,18.3,'reads')
arrow(70.5,49.5,77.7,49.5,'<|-|>')
arrow(77.7,28.7,67.4,28.7); label(72.5,30.6,'runs',ha='center')
from pathlib import Path
fig.tight_layout(pad=0.2); fig.savefig(Path(__file__).resolve().parent / 'fig_architecture.png',dpi=300)
print('ok')
