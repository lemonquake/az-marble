/**
 * Toolbar.jsx – Build tools panel (only visible in edit mode)
 */
const Toolbar = ({ mode, activeTool, onSelectTool }) => {
    if (mode !== 'edit') return null;

    const tools = [
        { id: 'multiselect', icon: '🖱️', label: 'Multi-Select', borderClass: 'border-indigo-500 text-indigo-400' },
        { id: 'normal',    icon: '🔲', label: 'Platform',  borderClass: '' },
        { id: 'start',     icon: '🚀', label: 'Start',     borderClass: 'border-blue-600 text-blue-400' },
        { id: 'escalator', icon: '🪜', label: 'Escalator', borderClass: 'border-yellow-600 text-yellow-400' },
        { id: 'bouncy',    icon: '🔵', label: 'Bouncy',    borderClass: 'border-pink-600 text-pink-400' },
        { id: 'goal',      icon: '🏁', label: 'Goal',      borderClass: 'border-emerald-600 text-emerald-400' },
    ];

    return (
        <div className="bg-gray-900/90 backdrop-blur-md border border-gray-700 rounded-xl shadow-2xl p-4 pointer-events-auto text-gray-200">
            <h2 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">Build Tools</h2>
            <div className="flex flex-col gap-2">
                {tools.map(tool => (
                    <button
                        key={tool.id}
                        onClick={() => onSelectTool(activeTool === tool.id ? null : tool.id)}
                        className={`px-4 py-2.5 rounded-lg font-medium transition-all duration-200 flex items-center gap-2 text-sm border
                            ${activeTool === tool.id
                                ? 'bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-500/20'
                                : `bg-gray-800 hover:bg-gray-700 text-gray-300 ${tool.borderClass || 'border-gray-600'}`
                            }`}
                    >
                        <span className="text-base">{tool.icon}</span> {tool.label}
                    </button>
                ))}
            </div>
            {activeTool && (
                <p className="text-[10px] text-gray-500 mt-3 text-center">
                    Click on the grid to place · <span className="text-gray-400">Esc</span> to cancel
                </p>
            )}
        </div>
    );
};

window.Toolbar = Toolbar;
