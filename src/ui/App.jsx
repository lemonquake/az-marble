/**
 * App.jsx – Root React component that wires everything together
 */
const { useState, useEffect, useCallback } = React;

const App = () => {
    const [mode, setMode] = useState('edit');
    const [selectedIds, setSelectedIds] = useState([]);
    const [selectedProps, setSelectedProps] = useState(null);
    const [activeSkin, setActiveSkin] = useState('Shiny Red');
    const [activeTool, setActiveTool] = useState(null);
    const [skinNames, setSkinNames] = useState([]);

    useEffect(() => {
        // Wait for engine to be ready
        const checkReady = setInterval(() => {
            if (window._gameReady) {
                clearInterval(checkReady);
                init();
            }
        }, 50);

        function init() {
            const game = window._game;

            // Get marble skin names
            setSkinNames(game.marble.getSkinNames());

            // Hook platform manager callbacks
            game.platformManager.onSelectionChange = (ids, props) => {
                setSelectedIds(ids);
                setSelectedProps(props ? { ...props } : null);
            };

            // Hook placement cancel
            game.placement.onCancelPlacement = () => {
                setActiveTool(null);
            };
        }

        return () => clearInterval(checkReady);
    }, []);

    const toggleMode = useCallback(() => {
        const newMode = mode === 'edit' ? 'play' : 'edit';
        setMode(newMode);
        setActiveTool(null);
        if (window._game) {
            window._game.setMode(newMode);
        }
    }, [mode]);

    const handleSelectTool = useCallback((toolId) => {
        setActiveTool(toolId);
        if (window._game) {
            window._activeTool = toolId;
            if (toolId && toolId !== 'multiselect') {
                window._game.placement.startPlacement(toolId);
            } else {
                window._game.placement.cancelPlacement();
            }
        }
    }, []);

    const handleUpdateProp = useCallback((key, value) => {
        if (selectedIds.length === 0 || !window._game) return;
        
        for (const id of selectedIds) {
            window._game.platformManager.update(id, { [key]: value });
        }
        
        // Refresh local state using the first selected item
        const plat = window._game.platformManager.getById(selectedIds[0]);
        if (plat) setSelectedProps({ ...plat.props });
    }, [selectedIds]);

    const handleDelete = useCallback(() => {
        if (!window._game) return;
        // Copy to avoid mutation issues
        const ids = [...selectedIds];
        for (const id of ids) {
            window._game.platformManager.remove(id);
        }
    }, [selectedIds]);

    const handleMerge = useCallback(() => {
        if (!window._game) return;
        window._game.platformManager.mergeSelected();
    }, []);

    const handleSelectSkin = useCallback((name) => {
        setActiveSkin(name);
        if (window._game) {
            window._game.marble.setSkin(name);
        }
    }, []);

    return (
        <div className="w-full h-full p-4 flex flex-col pointer-events-none">
            {/* Top Bar */}
            <TopBar mode={mode} onToggleMode={toggleMode} />

            {/* Main Content */}
            <div className="flex-1 flex justify-between items-start mt-4">
                {/* Left Column */}
                <div className="flex flex-col gap-4 w-64 pointer-events-none">
                    <Toolbar
                        mode={mode}
                        activeTool={activeTool}
                        onSelectTool={handleSelectTool}
                    />
                    <MarbleSelector
                        skinNames={skinNames}
                        activeSkin={activeSkin}
                        onSelectSkin={handleSelectSkin}
                    />
                </div>

                {/* Right Column */}
                <PropertiesPanel
                    mode={mode}
                    selectedIds={selectedIds}
                    selectedProps={selectedProps}
                    onUpdateProp={handleUpdateProp}
                    onDelete={handleDelete}
                    onMerge={handleMerge}
                />
            </div>
        </div>
    );
};

window.AppComponent = App;
