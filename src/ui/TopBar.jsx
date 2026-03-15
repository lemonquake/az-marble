/**
 * TopBar.jsx – Title, mode toggle, control hints
 * (Uses Babel in-browser JSX)
 */
const TopBar = ({ mode, onToggleMode }) => {
    return (
        <div className="flex justify-between items-start w-full">
            {/* Title & Mode Switcher */}
            <div className="bg-gray-900/90 backdrop-blur-md border border-gray-700 rounded-xl shadow-2xl px-5 py-3 pointer-events-auto text-gray-200 flex items-center gap-4">
                <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-emerald-400 mr-2 select-none">
                    Marble Maker
                </h1>
                <div className="flex bg-gray-950 rounded-lg p-1 border border-gray-700">
                    <button
                        className={`px-4 py-1.5 rounded-md text-sm font-bold transition-colors ${mode === 'edit' ? 'bg-gray-700 text-white shadow' : 'text-gray-500 hover:text-white'}`}
                        onClick={() => mode !== 'edit' && onToggleMode()}
                    >
                        ✏️ Editor
                    </button>
                    <button
                        className={`px-4 py-1.5 rounded-md text-sm font-bold transition-colors flex gap-2 ${mode === 'play' ? 'bg-emerald-600 text-white shadow' : 'text-gray-500 hover:text-white'}`}
                        onClick={() => mode !== 'play' && onToggleMode()}
                    >
                        ▶️ Play
                    </button>
                </div>
            </div>

            {/* Control Hints */}
            {mode === 'play' && (
                <div className="bg-gray-900/90 backdrop-blur-md border border-emerald-700 rounded-xl shadow-2xl px-6 py-3 pointer-events-auto">
                    <span className="text-emerald-300 font-mono text-sm font-bold">W A S D</span>
                    <span className="text-emerald-100/70 text-sm ml-2">to roll</span>
                    <span className="text-gray-500 mx-2">|</span>
                    <span className="text-emerald-100/70 text-sm">Mouse: look around</span>
                    <span className="text-gray-500 mx-2">|</span>
                    <span className="text-emerald-100/70 text-sm">Scroll: zoom</span>
                </div>
            )}
            {mode === 'edit' && (
                <div className="bg-gray-900/90 backdrop-blur-md border border-gray-700 rounded-xl shadow-2xl px-4 py-3 pointer-events-auto text-xs text-gray-400 text-right leading-relaxed">
                    Right-Click + Drag: Look<br />
                    Scroll: Zoom<br />
                    Left-Click: Select / Place
                </div>
            )}
        </div>
    );
};

window.TopBar = TopBar;
