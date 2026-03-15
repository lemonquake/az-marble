/**
 * PropertiesPanel.jsx – Selected platform properties editor
 */
const { useState: _useState, useEffect: _useEffect } = React;

const Slider = ({ label, value, min, max, step = 0.1, onChange }) => (
    <div className="mb-2.5">
        <div className="flex justify-between text-xs mb-1">
            <span className="text-gray-400">{label}</span>
            <span className="font-mono bg-gray-950 px-1.5 rounded text-blue-300 text-[11px]">{Number(value).toFixed(2)}</span>
        </div>
        <input
            type="range" min={min} max={max} step={step} value={value}
            onChange={e => onChange(parseFloat(e.target.value))}
            className="w-full h-1.5 bg-gray-700 rounded-lg appearance-none cursor-pointer"
        />
    </div>
);

const SectionHeader = ({ children, color = 'text-gray-500' }) => (
    <h3 className={`text-[10px] ${color} uppercase tracking-wider mb-2 font-bold`}>{children}</h3>
);

const Section = ({ children, title, titleColor, borderColor = 'border-gray-700/50', bgColor = 'bg-gray-800/50' }) => (
    <div className={`${bgColor} p-3 rounded-lg border ${borderColor}`}>
        <SectionHeader color={titleColor}>{title}</SectionHeader>
        {children}
    </div>
);

const PropertiesPanel = ({ mode, selectedIds, selectedProps, onUpdateProp, onDelete, onMerge }) => {
    if (mode !== 'edit' || !selectedIds || selectedIds.length === 0 || !selectedProps) return null;

    const p = selectedProps;
    const u = onUpdateProp;
    const isMulti = selectedIds.length > 1;

    return (
        <div className="bg-gray-900/90 backdrop-blur-md border border-gray-700 rounded-xl shadow-2xl p-4 pointer-events-auto text-gray-200 w-72 overflow-y-auto max-h-[80vh]">
            <h2 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-4">Properties</h2>

            {isMulti && (
                <div className="mb-4 p-2 bg-indigo-900/40 border border-indigo-700/50 rounded flex items-center justify-between">
                    <span className="text-xs text-indigo-300 font-medium">
                        {selectedIds.length} items selected
                    </span>
                    <button
                        onClick={onMerge}
                        className="px-2 py-1 text-[10px] font-bold uppercase rounded bg-indigo-600 hover:bg-indigo-500 text-white transition-colors"
                    >
                        Merge
                    </button>
                </div>
            )}

            {/* Type badge & Delete */}
            <div className="mb-4 flex flex-col gap-2">
                <div className="flex justify-between items-center">
                    <span className="text-xs px-2 py-1 bg-gray-800 rounded text-gray-300 capitalize border border-gray-600">
                        Type: {isMulti ? 'Mixed/Multiple' : p.type}
                    </span>
                    <button
                        onClick={onDelete}
                        className="px-2 py-1 text-xs font-bold rounded-lg bg-red-900/80 hover:bg-red-800 text-red-100 border border-red-700/50 transition-colors"
                    >
                        Delete
                    </button>
                </div>
                {!isMulti && (
                    <select
                        value={p.type}
                        onChange={e => u('type', e.target.value)}
                        className="w-full bg-gray-800 border border-gray-600 text-gray-200 text-xs rounded px-2 py-1.5 outline-none font-medium"
                    >
                        <option value="normal">Normal</option>
                        <option value="start">Start</option>
                        <option value="goal">Goal</option>
                        <option value="escalator">Escalator</option>
                        <option value="bouncy">Bouncy</option>
                    </select>
                )}
            </div>

            <div className="space-y-3 opacity-90 transition-opacity hover:opacity-100">
                {/* Position */}
                <Section title="Position" titleColor="text-gray-500">
                    <Slider label="X" min={-50} max={50} value={p.x} onChange={v => u('x', v)} />
                    <Slider label="Y" min={-20} max={30} value={p.y} onChange={v => u('y', v)} />
                    <Slider label="Z" min={-50} max={50} value={p.z} onChange={v => u('z', v)} />
                </Section>

                {/* Scale */}
                <Section title="Size" titleColor="text-gray-500">
                    <Slider label="Width"  min={0.5} max={30} value={p.sx} onChange={v => u('sx', v)} />
                    <Slider label="Height" min={0.1} max={5}  value={p.sy} onChange={v => u('sy', v)} />
                    <Slider label="Depth"  min={0.5} max={30} value={p.sz} onChange={v => u('sz', v)} />
                </Section>

                {/* Rotation */}
                <Section title="Rotation" titleColor="text-gray-500">
                    <Slider label="Pitch (X)" min={-3.14} max={3.14} step={0.01} value={p.rx} onChange={v => u('rx', v)} />
                    <Slider label="Yaw (Y)"   min={-3.14} max={3.14} step={0.01} value={p.ry} onChange={v => u('ry', v)} />
                    <Slider label="Roll (Z)"  min={-3.14} max={3.14} step={0.01} value={p.rz} onChange={v => u('rz', v)} />
                </Section>

                {/* Curve */}
                <Section title="Curve" titleColor="text-purple-400" borderColor="border-purple-900/50" bgColor="bg-purple-900/20">
                    <Slider label="Curve Amount" min={0} max={2} step={0.05} value={p.curve || 0} onChange={v => u('curve', v)} />
                    <p className="text-[10px] text-gray-500 mt-1">0 = flat, higher = more arc</p>
                </Section>

                {/* Physics */}
                <Section title="Physics & Logic" titleColor="text-blue-400" borderColor="border-blue-900/50" bgColor="bg-blue-900/20">
                    <Slider label="Friction" min={0} max={1} step={0.05} value={p.friction} onChange={v => u('friction', v)} />

                    {p.type === 'normal' && (
                        <Slider label="Boost Force" min={0} max={100} value={p.acceleration} onChange={v => u('acceleration', v)} />
                    )}
                    {p.type === 'escalator' && (
                        <Slider label="Escalator Speed" min={1} max={30} value={p.escalatorSpeed} onChange={v => u('escalatorSpeed', v)} />
                    )}
                </Section>
            </div>
        </div>
    );
};

window.PropertiesPanel = PropertiesPanel;
