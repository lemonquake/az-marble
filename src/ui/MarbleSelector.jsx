/**
 * MarbleSelector.jsx – Marble skin picker
 */
const SKIN_COLORS = {
    'Shiny Red': '#ef4444',
    'Matte Blue': '#3b82f6',
    'Glowing Gold': '#eab308',
    'Glass': '#e0e7ff',
    'Chrome': '#d1d5db',
};

const MarbleSelector = ({ skinNames, activeSkin, onSelectSkin }) => {
    return (
        <div className="bg-gray-900/90 backdrop-blur-md border border-gray-700 rounded-xl shadow-2xl p-4 pointer-events-auto text-gray-200">
            <h2 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">Marble Style</h2>
            <div className="flex flex-col gap-1.5">
                {skinNames.map(name => (
                    <button
                        key={name}
                        onClick={() => onSelectSkin(name)}
                        className={`text-left px-3 py-2 rounded-md text-sm border transition-all duration-150
                            ${activeSkin === name
                                ? 'bg-blue-600/30 border-blue-500 text-white'
                                : 'border-gray-700 text-gray-400 hover:bg-gray-800 hover:text-gray-200'
                            }`}
                    >
                        <span
                            className="inline-block w-3 h-3 rounded-full mr-2 shadow-sm"
                            style={{ background: SKIN_COLORS[name] || '#888' }}
                        ></span>
                        {name}
                    </button>
                ))}
            </div>
        </div>
    );
};

window.MarbleSelector = MarbleSelector;
