// Global state
let currentData = null;
let currentView = 'table';
let chartInstance = null;
let mapInstance = null;
// Pagination State
let currentPage = 1;
let rowsPerPage = 10;
let tableData = []; // Flattened or processed data for table
let filteredTableData = []; // Data after search/filter

// DOM Elements
const jsonInput = document.getElementById('jsonInput');
const messageBox = document.getElementById('messageBox');
const vizContent = document.getElementById('vizContent');

// Sample Data
const sampleData = {
    basic: { "name": "John Doe", "age": 30, "email": "john@example.com", "active": true, "city": "New York", "salary": 75000 },
    array: [
        { "id": 1, "product": "Laptop", "price": 999, "stock": 50 },
        { "id": 2, "product": "Phone", "price": 699, "stock": 120 },
        { "id": 3, "product": "Tablet", "price": 449, "stock": 75 },
        { "id": 4, "product": "Watch", "price": 299, "stock": 200 }
    ],
    nested: {
        "company": "TechCorp",
        "founded": 2010,
        "departments": {
            "engineering": { "headCount": 50, "budget": 2000000, "projects": ["Alpha", "Beta"] },
            "sales": { "headCount": 30, "budget": 800000, "regions": ["North", "South"] }
        }
    },
    geo: {
        "locations": [
            { "name": "New York", "lat": 40.7128, "lng": -74.0060, "population": 8400000 },
            { "name": "London", "lat": 51.5074, "lng": -0.1278, "population": 8982000 },
            { "name": "Tokyo", "lat": 35.6762, "lng": 139.6503, "population": 13960000 }
        ]
    },
    chart: {
        "sales": { "Q1": 45000, "Q2": 52000, "Q3": 49000, "Q4": 63000 },
        "expenses": { "Q1": 32000, "Q2": 28000, "Q3": 35000, "Q4": 31000 }
    },
    users: [
        { "id": 1, "name": "Alice", "role": "Admin", "score": 95, "active": true },
        { "id": 2, "name": "Bob", "role": "User", "score": 82, "active": true },
        { "id": 3, "name": "Charlie", "role": "Moderator", "score": 78, "active": false }
    ]
};

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    // Input listener
    jsonInput.addEventListener('input', debounce(autoVisualize, 500));
    jsonInput.addEventListener('paste', () => setTimeout(autoVisualize, 50));

    // Tab switching
    document.querySelectorAll('.viz-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.viz-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            currentView = tab.dataset.view;
            if (currentData) renderVisualization();
        });
    });

    // Resizer Logic
    initResizer();
});

// --- Split Screen Resizer ---
function initResizer() {
    const resizer = document.getElementById('dragMe');
    const leftPanel = document.getElementById('leftPanel');
    const rightPanel = document.getElementById('rightPanel');
    const container = document.getElementById('split-container');
    
    let isResizing = false;

    resizer.addEventListener('mousedown', (e) => {
        isResizing = true;
        resizer.classList.add('active');
        document.body.style.cursor = 'col-resize';
        document.body.style.userSelect = 'none';
    });

    document.addEventListener('mousemove', (e) => {
        if (!isResizing) return;
        
        const containerRect = container.getBoundingClientRect();
        const pointerRelativeXpos = e.clientX - containerRect.left;
        
        // Min width constraint (in px)
        const minWidth = 200;
        
        if (pointerRelativeXpos > minWidth && pointerRelativeXpos < containerRect.width - minWidth) {
            const newLeftWidth = (pointerRelativeXpos / containerRect.width) * 100;
            leftPanel.style.width = `${newLeftWidth}%`;
        }
    });

    document.addEventListener('mouseup', () => {
        if(isResizing) {
            isResizing = false;
            resizer.classList.remove('active');
            document.body.style.cursor = '';
            document.body.style.userSelect = '';
            // Refresh charts or maps if needed
            if(mapInstance) setTimeout(() => mapInstance.invalidateSize(), 100);
            if(chartInstance) chartInstance.resize();
        }
    });
}

// --- Navigation & UI ---

function toggleFullScreen() {
    if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(err => {
            console.error(`Error attempting to enable full-screen mode: ${err.message}`);
        });
        document.getElementById('fullscreen-icon').textContent = '⛶';
    } else {
        if (document.exitFullscreen) {
            document.exitFullscreen();
        }
        document.getElementById('fullscreen-icon').textContent = '⛶';
    }
}

function openModal(id) {
    document.getElementById(id).style.display = 'block';
}

function closeModal(id) {
    document.getElementById(id).style.display = 'none';
}

// Close modal when clicking outside
window.onclick = function(event) {
    if (event.target.classList.contains('modal')) {
        event.target.style.display = "none";
    }
}

// --- Core JSON Logic ---

function debounce(func, wait) {
    let timeout;
    return function(...args) {
        clearTimeout(timeout);
        timeout = setTimeout(() => func.apply(this, args), wait);
    };
}

function autoVisualize() {
    const input = jsonInput.value.trim();
    if (!input) {
        vizContent.innerHTML = `
            <div class="viz-placeholder">
                <div class="viz-placeholder-icon">📊</div>
                <p>Paste JSON to see the magic happen</p>
            </div>`;
        currentData = null;
        hideMessage();
        return;
    }

    try {
        const parsed = JSON.parse(input);
        currentData = parsed;
        showMessage('✅ Valid JSON - Visualized!', 'success');
        renderVisualization();
    } catch (e) {
        // Silent fail on auto-viz, user is likely typing
    }
}

function formatJSON() {
    const input = jsonInput.value.trim();
    if (!input) { showMessage('Please enter JSON.', 'error'); return; }
    try {
        const parsed = JSON.parse(input);
        jsonInput.value = JSON.stringify(parsed, null, 2);
        showMessage('✅ Formatted successfully!', 'success');
        currentData = parsed;
        renderVisualization();
    } catch (e) {
        showMessage(`❌ Invalid JSON: ${e.message}`, 'error');
    }
}

function minifyJSON() {
    const input = jsonInput.value.trim();
    if (!input) { showMessage('Please enter JSON.', 'error'); return; }
    try {
        const parsed = JSON.parse(input);
        jsonInput.value = JSON.stringify(parsed);
        showMessage('✅ Minified successfully!', 'success');
    } catch (e) {
        showMessage(`❌ Invalid JSON: ${e.message}`, 'error');
    }
}

function fixJSON() {
    let input = jsonInput.value.trim();
    if (!input) { showMessage('Please enter JSON.', 'error'); return; }
    
    // Simple heuristics for fixing
    let fixed = input
        .replace(/'/g, '"') // Replace single quotes
        .replace(/(\w+):/g, '"$1":') // Quote keys
        .replace(/,\s*([\]}])/g, '$1'); // Remove trailing commas

    try {
        const parsed = JSON.parse(fixed);
        jsonInput.value = JSON.stringify(parsed, null, 2);
        currentData = parsed;
        showMessage('🔧 Auto-fixed and Formatted!', 'warning');
        renderVisualization();
    } catch (e) {
        showMessage(`❌ Could not auto-fix: ${e.message}`, 'error');
    }
}

function clearAll() {
    jsonInput.value = '';
    currentData = null;
    hideMessage();
    vizContent.innerHTML = `
        <div class="viz-placeholder">
            <div class="viz-placeholder-icon">📊</div>
            <p>Paste JSON to see the magic happen</p>
        </div>`;
}

function loadSample(type) {
    jsonInput.value = JSON.stringify(sampleData[type], null, 2);
    formatJSON();
}

function showMessage(text, type) {
    messageBox.className = 'message-box ' + type;
    messageBox.innerHTML = text;
}

function hideMessage() {
    messageBox.style.display = 'none';
}

// --- Visualization Renderers ---

function renderVisualization() {
    if (chartInstance) { chartInstance.destroy(); chartInstance = null; }
    if (mapInstance) { mapInstance.remove(); mapInstance = null; }

    vizContent.innerHTML = ''; // Clear

    switch (currentView) {
        case 'grid': vizContent.innerHTML = renderGridView(currentData); break;
        case 'table': renderTableView(currentData); break; // renderTableView handles innerHTML
        case 'tree': vizContent.innerHTML = `<div class="tree-view">${renderTreeView(currentData, '')}</div>`; break;
        case 'map': vizContent.innerHTML = renderKeyValueMap(currentData); break;
        case 'chart': vizContent.innerHTML = renderChartView(currentData); break;
        case 'geo': 
            vizContent.innerHTML = '<div class="map-container"><div id="map"></div></div>';
            setTimeout(() => renderGeoMap(currentData), 100);
            break;
        case 'geometric': vizContent.innerHTML = renderGeometricView(currentData); break;
        case 'stats': vizContent.innerHTML = renderStatsView(currentData); break;
        case 'raw': vizContent.innerHTML = `<pre style="white-space: pre-wrap; font-family: 'Fira Code'">${syntaxHighlight(JSON.stringify(currentData, null, 2))}</pre>`; break;
    }
}

// 1. Grid View
function renderGridView(data) {
    let html = '<div class="grid-view">';
    const items = Array.isArray(data) ? data : [data];
    items.forEach((item, index) => {
        if (typeof item === 'object' && item !== null) {
            Object.entries(item).forEach(([key, value]) => {
                html += `
                    <div class="grid-card">
                        <div class="grid-card-key">${key}</div>
                        <div class="grid-card-value">${formatValue(value)}</div>
                        <div class="grid-card-type">${getType(value)}</div>
                    </div>`;
            });
        } else {
            html += `
                <div class="grid-card">
                    <div class="grid-card-key">Item ${index}</div>
                    <div class="grid-card-value">${formatValue(item)}</div>
                    <div class="grid-card-type">${getType(item)}</div>
                </div>`;
        }
    });
    html += '</div>';
    return html;
}

// 2. Table View with Pagination & Column Search
function renderTableView(data) {
    currentPage = 1;
    
    // Logic to determine if we show a "List of Objects" (Horizontal Table) or "Single Object Properties" (Vertical Table)
    if (Array.isArray(data)) {
        tableData = data;
        renderHorizontalTable();
    } else if (typeof data === 'object' && data !== null) {
        // Check if there is a dominant array property to flatten?
        // The user wants hierarchical tables. Flattening might be confusing.
        // Let's treat the Root Object as a "Map" (Vertical Table) by default 
        // unless it strongly looks like a wrapper for a list.
        
        const values = Object.values(data);
        const arrayProp = values.find(v => Array.isArray(v) && v.length > 0 && typeof v[0] === 'object');
        
        // If the object is simple (e.g. just keys), Vertical Table is best.
        // If the user wants to see the array, they can expand it in Vertical Table.
        // But for "Table View", usually people expect rows.
        // Let's support both or pick the best.
        
        // New Strategy:
        // If it's a single object, render a "Root Key-Value Table".
        // This effectively makes it recursive from the top.
        
        renderRootObjectTable(data);
    } else {
        vizContent.innerHTML = '<p>Data not suitable for table view.</p>';
    }
}

function renderRootObjectTable(data) {
    // Determine headers: Key, Value
    // We use the same generic logic as nested tables
    const html = `
        <div class="table-wrapper">
            <div class="table-container" style="border:none">
                <table class="data-table" id="dataTable">
                    <thead>
                        <tr>
                            <th>Key</th>
                            <th>Value</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${Object.entries(data).map(([k, v]) => `
                            <tr>
                                <td style="font-weight:600; color:var(--primary)">${k}</td>
                                <td>${formatComplexValue(v)}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>`;
    vizContent.innerHTML = html;
}

function renderHorizontalTable() {
    if (tableData.length === 0) {
        vizContent.innerHTML = '<p>Empty dataset.</p>';
        return;
    }
    filteredTableData = [...tableData];
    updateTableDOM();
}

function updateTableDOM() {
    // Collect all keys
    const keys = new Set();
    filteredTableData.forEach(i => {
        if(typeof i === 'object' && i !== null) Object.keys(i).forEach(k => keys.add(k));
    });
    const headers = Array.from(keys);

    if (headers.length === 0) {
        vizContent.innerHTML = '<p>No columns found.</p>';
        return;
    }

    // Pagination Calculation
    const totalRows = filteredTableData.length;
    const totalPages = Math.ceil(totalRows / rowsPerPage);
    const startIndex = (currentPage - 1) * rowsPerPage;
    const endIndex = startIndex + rowsPerPage;
    const currentSlice = filteredTableData.slice(startIndex, endIndex);

    // Build Table HTML
    let html = `
    <div class="table-wrapper">
        <div class="table-controls">
            <div class="pagination-controls">
                <span>Rows per page: </span>
                <select id="rowsPerPage" onchange="changeRowsPerPage(this.value)">
                    <option value="5" ${rowsPerPage==5?'selected':''}>5</option>
                    <option value="10" ${rowsPerPage==10?'selected':''}>10</option>
                    <option value="25" ${rowsPerPage==25?'selected':''}>25</option>
                    <option value="100" ${rowsPerPage==100?'selected':''}>100</option>
                </select>
                <span> | Total: ${totalRows} rows</span>
            </div>
            <div>
                 <input type="text" class="table-global-search" placeholder="🔍 Global Search..." onkeyup="handleTableSearch(this.value, 'global')">
            </div>
        </div>
        <div class="table-container">
            <table class="data-table" id="dataTable">
                <thead>
                    <tr>
                        ${headers.map(h => `
                            <th>
                                <div class="th-content">
                                    <span>${h}</span>
                                    <input type="text" class="column-search" placeholder="Search ${h}..." onkeyup="handleTableSearch(this.value, '${h}')">
                                </div>
                            </th>
                        `).join('')}
                    </tr>
                </thead>
                <tbody>
    `;
    
    if (currentSlice.length === 0) {
        html += '<tr><td colspan="' + headers.length + '" style="text-align:center; padding: 20px;">No matching records found</td></tr>';
    } else {
        currentSlice.forEach(item => {
            if (typeof item !== 'object' || item === null) return;
            html += '<tr>';
            headers.forEach(h => {
                let val = item[h];
                html += `<td>${formatValueSimple(val)}</td>`;
            });
            html += '</tr>';
        });
    }

    html += `
                </tbody>
            </table>
        </div>
        
        <div class="pagination-footer">
            <button class="btn-page" onclick="changePage(-1)" ${currentPage === 1 ? 'disabled' : ''}>Prev</button>
            <span> Page ${currentPage} of ${totalPages || 1} </span>
            <button class="btn-page" onclick="changePage(1)" ${currentPage === totalPages || totalPages === 0 ? 'disabled' : ''}>Next</button>
        </div>
    </div>`;
    
    vizContent.innerHTML = html;
    
    // Restore focus to input if this was a search update
    // Note: In a real React/Vue app this is automatic, here it's tricky with innerHTML replacement.
    // For simplicity, we just re-render. 
    // Ideally, we'd update only tbody, but for this task, full re-render is acceptable or we use a more complex DOM manipulation.
    // To fix focus loss on typing: we'll check if there's an active element and try to restore it by ID/attribute if possible, 
    // but simplified approach is usually acceptable for this scope.
    // Actually, re-rendering the whole table on every keystroke causes input focus loss. 
    // Let's optimize: We only re-render if we really need to (pagination change).
    // For search, we should probably just filter visible rows if no pagination, but with pagination we must re-render slice.
    // Workaround: We will let the "handleTableSearch" function debounce and re-render.
}

let searchState = {
    global: '',
    columns: {}
};

function handleTableSearch(val, type) {
    if (type === 'global') {
        searchState.global = val.toLowerCase();
    } else {
        searchState.columns[type] = val.toLowerCase();
    }
    
    // Apply filters
    filteredTableData = tableData.filter(item => {
        // Global Check
        if (searchState.global) {
            const rowStr = Object.values(item).map(v => String(v).toLowerCase()).join(' ');
            if (!rowStr.includes(searchState.global)) return false;
        }

        // Column Checks
        for (const [col, searchVal] of Object.entries(searchState.columns)) {
            if (!searchVal) continue;
            let itemVal = item[col];
            // Handle objects for search
            if (typeof itemVal === 'object' && itemVal !== null) {
                itemVal = JSON.stringify(itemVal);
            } else {
                itemVal = String(itemVal || '');
            }
            
            if (!itemVal.toLowerCase().includes(searchVal)) return false;
        }
        return true;
    });

    currentPage = 1; // Reset to first page on search
    
    // We need to re-render to show new results, but we want to keep focus.
    // Since we destroy DOM with innerHTML, keeping focus is hard.
    // A simple trick: Just render. The user might have to re-focus or we debounce heavily.
    // Better: Don't use innerHTML for the whole thing if possible. 
    // For this assignment, simple re-render is standard, but let's try to restore focus if possible.
    
    const activeId = document.activeElement ? document.activeElement : null;
    
    updateTableDOM();
    
    // Attempt to restore focus (basic)
    // This is hard because elements are recreated. 
    // We can match by column index or class.
    if (type === 'global') {
        const el = document.querySelector('.table-global-search');
        if(el) {
            el.value = searchState.global;
            el.focus();
        }
    } else {
        // Find input for this column
        const inputs = document.querySelectorAll('.column-search');
        // We need to find the index of the column we just typed in
        // We can just loop and fill values from searchState
        inputs.forEach((input, idx) => {
             // Find header name for this input
             const th = input.closest('th');
             const headerName = th.querySelector('span').textContent;
             if (headerName === type) {
                 input.value = searchState.columns[type];
                 input.focus();
             }
        });
    }
    
    // Restore other inputs values
    restoreSearchInputs();
}

function restoreSearchInputs() {
     const globalEl = document.querySelector('.table-global-search');
     if(globalEl) globalEl.value = searchState.global;

     const inputs = document.querySelectorAll('.column-search');
     inputs.forEach(input => {
         const th = input.closest('th');
         const headerName = th.querySelector('span').textContent;
         if (searchState.columns[headerName]) {
             input.value = searchState.columns[headerName];
         }
     });
}

function changePage(delta) {
    const totalPages = Math.ceil(filteredTableData.length / rowsPerPage);
    const newPage = currentPage + delta;
    if (newPage >= 1 && newPage <= totalPages) {
        currentPage = newPage;
        updateTableDOM();
        restoreSearchInputs();
    }
}

function changeRowsPerPage(val) {
    rowsPerPage = parseInt(val);
    currentPage = 1;
    updateTableDOM();
    restoreSearchInputs();
}

// 3. Tree View
function renderTreeView(data, indent) {
    if (data === null) return '<span class="tree-null">null</span>';
    if (typeof data === 'string') return `<span class="tree-string">"${data}"</span>`;
    if (typeof data === 'number') return `<span class="tree-number">${data}</span>`;
    if (typeof data === 'boolean') return `<span class="tree-boolean">${data}</span>`;
    
    if (Array.isArray(data)) {
        if (data.length === 0) return '<span class="tree-bracket">[]</span>';
        let html = '<span class="tree-bracket">[</span><div class="tree-node">';
        data.forEach((item, i) => {
            html += renderTreeView(item, indent + '  ');
            if (i < data.length - 1) html += ',';
            html += '<br>';
        });
        html += '</div><span class="tree-bracket">]</span>';
        return html;
    }
    
    if (typeof data === 'object') {
        const keys = Object.keys(data);
        if (keys.length === 0) return '<span class="tree-bracket">{}</span>';
        let html = '<span class="tree-bracket">{</span><div class="tree-node">';
        keys.forEach((key, i) => {
            html += `<span class="tree-key">"${key}"</span>: `;
            html += renderTreeView(data[key], indent + '  ');
            if (i < keys.length - 1) html += ',';
            html += '<br>';
        });
        html += '</div><span class="tree-bracket">}</span>';
        return html;
    }
    return String(data);
}

// 4. KV Map
function renderKeyValueMap(data) {
    let html = '<div class="kv-map">';
    function flatten(obj, prefix = '') {
        let result = [];
        for (const [key, value] of Object.entries(obj)) {
            const fullKey = prefix ? `${prefix}.${key}` : key;
            if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
                result = result.concat(flatten(value, fullKey));
            } else {
                result.push({ key: fullKey, value });
            }
        }
        return result;
    }
    const items = Array.isArray(data) ? data : flatten(data);
    
    if (Array.isArray(data)) {
        data.forEach((item, i) => {
            if (typeof item === 'object') {
                 Object.entries(item).forEach(([k,v]) => {
                     html += `<div class="kv-item"><span class="kv-key">[${i}].${k}</span><span class="kv-arrow">→</span><span class="kv-value">${formatValueSimple(v)}</span></div>`;
                 });
            } else {
                 html += `<div class="kv-item"><span class="kv-key">[${i}]</span><span class="kv-arrow">→</span><span class="kv-value">${formatValueSimple(item)}</span></div>`;
            }
        });
    } else {
        items.forEach(({ key, value }) => {
            html += `<div class="kv-item"><span class="kv-key">${key}</span><span class="kv-arrow">→</span><span class="kv-value">${formatValueSimple(value)}</span></div>`;
        });
    }
    html += '</div>';
    return html;
}

// 5. Charts
function renderChartView(data) {
    let html = `
        <div class="chart-container">
            <div class="chart-options">
                 <select class="chart-select" id="chartType" onchange="updateChartType()">
                    <option value="bar">Bar</option>
                    <option value="line">Line</option>
                    <option value="pie">Pie</option>
                    <option value="doughnut">Doughnut</option>
                 </select>
            </div>
            <canvas id="chartCanvas"></canvas>
        </div>`;
    
    setTimeout(() => createChart(data, 'bar'), 100);
    return html;
}

function createChart(data, type) {
    const ctx = document.getElementById('chartCanvas');
    if (!ctx) return;
    
    // Extract labels and values
    let labels = [];
    let values = [];
    let datasetLabel = 'Data';

    if (Array.isArray(data) && data.length > 0 && typeof data[0] === 'object') {
        // Assume array of objects, look for label/value pair
        const keys = Object.keys(data[0]);
        // Simple heuristic: 1st string is label, 1st number is value
        const labelKey = keys.find(k => typeof data[0][k] === 'string') || keys[0];
        const valueKey = keys.find(k => typeof data[0][k] === 'number');
        
        if (valueKey) {
            labels = data.map(d => d[labelKey]);
            values = data.map(d => d[valueKey]);
            datasetLabel = valueKey;
        }
    } else if (typeof data === 'object') {
        // Object keys as labels, values as data (if numbers)
        Object.entries(data).forEach(([k,v]) => {
            if(typeof v === 'number') {
                labels.push(k);
                values.push(v);
            } else if (typeof v === 'object') {
                // Nested numbers?
                const subKeys = Object.keys(v);
                const subVal = Object.values(v).find(x => typeof x === 'number');
                if (subVal !== undefined) {
                    labels.push(k);
                    values.push(subVal);
                }
            }
        });
    }

    if (values.length === 0) {
        // Fallback dummy
        labels = ['No Numeric Data Found']; 
        values = [0];
    }

    const colors = labels.map((_, i) => `hsl(${i * 45}, 70%, 60%)`);

    chartInstance = new Chart(ctx, {
        type: type,
        data: {
            labels: labels,
            datasets: [{
                label: datasetLabel,
                data: values,
                backgroundColor: colors,
                borderWidth: 1
            }]
        },
        options: { responsive: true, maintainAspectRatio: false }
    });
}

function updateChartType() {
    const type = document.getElementById('chartType').value;
    if (chartInstance) {
        chartInstance.config.type = type;
        chartInstance.update();
    }
}

// 6. Geo Map
function renderGeoMap(data) {
    const locations = [];
    function findLocs(obj) {
        if (!obj || typeof obj !== 'object') return;
        if (Array.isArray(obj)) { obj.forEach(findLocs); return; }
        
        const lat = obj.lat || obj.latitude || obj.Lat;
        const lng = obj.lng || obj.lon || obj.longitude || obj.Lng;
        
        if (lat && lng) {
            locations.push({ lat, lng, name: obj.name || 'Location' });
        }
        Object.values(obj).forEach(findLocs);
    }
    findLocs(data);

    if (locations.length === 0) {
        document.getElementById('map').innerHTML = '<p style="padding:20px; color:var(--text-secondary)">No coordinates (lat/lng) found.</p>';
        return;
    }

    mapInstance = L.map('map').setView([locations[0].lat, locations[0].lng], 2);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(mapInstance);
    
    locations.forEach(loc => {
        L.marker([loc.lat, loc.lng]).addTo(mapInstance).bindPopup(loc.name);
    });
}

// 7. Geometric
function renderGeometricView(data) {
    let html = '<div class="geometric-container">';
    const values = [];
    
    function extractNums(obj, p='') {
        if (typeof obj === 'number') values.push({key: p, val: obj});
        else if (typeof obj === 'object' && obj !== null) {
            Object.entries(obj).forEach(([k,v]) => extractNums(v, p?`${p}.${k}`:k));
        }
    }
    extractNums(data);

    if (values.length === 0) return '<p>No numbers to visualize.</p>';

    const max = Math.max(...values.map(v => v.val));
    values.forEach((item, i) => {
        const size = Math.max(40, Math.min(150, (item.val / max) * 150));
        const color = `hsl(${i * 60}, 70%, 60%)`;
        html += `
            <div class="geometric-shape">
                <div class="shape-circle" style="width:${size}px; height:${size}px; background:${color}">
                    ${Math.round(item.val)}
                </div>
                <div class="shape-label">${item.key}</div>
            </div>`;
    });
    html += '</div>';
    return html;
}

// 8. Stats
function renderStatsView(data) {
    // Basic stats calculation
    let count = 0, depth = 0;
    function traverse(o, d) {
        count++;
        if (d > depth) depth = d;
        if (typeof o === 'object' && o !== null) {
            Object.values(o).forEach(v => traverse(v, d+1));
        }
    }
    traverse(data, 0);

    return `
        <div class="stats-grid">
            <div class="stat-card"><div class="stat-value">${count}</div><div class="stat-label">Total Nodes</div></div>
            <div class="stat-card"><div class="stat-value">${depth}</div><div class="stat-label">Max Depth</div></div>
            <div class="stat-card"><div class="stat-value">${JSON.stringify(data).length}</div><div class="stat-label">Char Count</div></div>
        </div>
    `;
}

// --- Exports ---
function exportToPDF() {
    if(!currentData) { showMessage('No data to export', 'error'); return; }
    
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    doc.setFontSize(20);
    doc.text("JsonBest Report", 10, 10);
    doc.setFontSize(10);
    doc.text("Generated on: " + new Date().toLocaleString(), 10, 20);

    const text = JSON.stringify(currentData, null, 2);
    const splitText = doc.splitTextToSize(text, 190);
    
    // Simple text dump for now, or use autoTable if it's an array
    if(Array.isArray(currentData)) {
         // Try table
         const keys = Object.keys(currentData[0] || {});
         const body = currentData.map(obj => keys.map(k => String(obj[k])));
         doc.autoTable({
             head: [keys],
             body: body,
             startY: 30
         });
    } else {
        doc.text(splitText, 10, 30);
    }
    
    doc.save("jsonbest-export.pdf");
}

function exportToExcel() {
    if(!currentData) { showMessage('No data to export', 'error'); return; }
    
    let ws;
    if(Array.isArray(currentData)) {
        ws = XLSX.utils.json_to_sheet(currentData);
    } else {
        // Wrap in array
        ws = XLSX.utils.json_to_sheet([currentData]);
    }
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Data");
    XLSX.writeFile(wb, "jsonbest-export.xlsx");
}

function exportToJSON() {
    if(!currentData) return;
    const blob = new Blob([JSON.stringify(currentData, null, 2)], {type: "application/json"});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = "data.json";
    a.click();
}

// Helpers for nested table logic
function formatComplexValue(value) {
    if (value === null) return '<span style="color:var(--text-secondary)">null</span>';
    if (value === undefined) return '<span style="color:var(--text-secondary)">-</span>';
    
    if (typeof value === 'object') {
        const isArray = Array.isArray(value);
        const keys = Object.keys(value);
        const count = isArray ? value.length : keys.length;
        
        if (count === 0) return `<span class="type-badge" style="opacity:0.7">${isArray ? '[]' : '{}'} Empty</span>`;

        let label = isArray ? `List (${count})` : `Item {${count}}`;
        let icon = isArray ? '📚' : '📦';
        let isNamed = false;

        // Heuristic for better name
        if (!isArray) {
            // Priority keys for naming
            const nameKeys = ['name', 'title', 'label', 'id', 'code', 'slug', 'type', 'category', 'username', 'email'];
            // Find first matching key (case-insensitive)
            const actualKey = keys.find(k => nameKeys.includes(k.toLowerCase()));
            
            if (actualKey) {
                const val = value[actualKey];
                if (val && (typeof val === 'string' || typeof val === 'number')) {
                    let strVal = String(val);
                    if (strVal.length > 25) strVal = strVal.substring(0, 22) + '...';
                    label = strVal;
                    isNamed = true;
                    // Change icon for named items
                    if(actualKey.toLowerCase().includes('name') || actualKey.toLowerCase() === 'user') icon = '👤';
                    else if(actualKey.toLowerCase() === 'id') icon = '🔖';
                    else icon = '🏷️';
                }
            }
        }

        // Generate a unique ID for toggle
        const id = 'nested-' + Math.random().toString(36).substr(2, 9);
        
        // Return a container with toggle button and hidden content
        return `
            <div class="complex-cell">
                <div class="summary-container" onclick="toggleNested('${id}', this)" title="${isArray ? 'Array' : 'Object'} with ${count} items">
                    <button class="btn-expand" id="btn-${id}">▶</button>
                    <span class="type-badge ${isNamed ? 'named' : ''}">
                        <span class="badge-icon">${icon}</span> 
                        <span class="badge-text">${label}</span>
                        ${isNamed ? `<span class="badge-count"> {${count}}</span>` : ''}
                    </span>
                </div>
                <div id="${id}" class="nested-container hidden">
                    ${generateNestedHTML(value)}
                </div>
            </div>
        `;
    }
    return String(value);
}

function generateNestedHTML(data) {
    // If it's an array of objects, use a table
    if (Array.isArray(data)) {
        if (data.length > 0 && typeof data[0] === 'object' && data[0] !== null) {
            // Table for array of objects
            const keys = new Set();
            data.forEach(item => Object.keys(item).forEach(k => keys.add(k)));
            const headers = Array.from(keys);
            
            let html = '<table class="nested-table"><thead><tr>';
            headers.forEach(h => html += `<th>${h}</th>`);
            html += '</tr></thead><tbody>';
            
            data.forEach(row => {
                html += '<tr>';
                headers.forEach(h => {
                    html += `<td>${formatComplexValue(row[h])}</td>`;
                });
                html += '</tr>';
            });
            html += '</tbody></table>';
            return html;
        } else {
            // Simple list for array of primitives
            let html = '<table class="nested-table"><tbody>';
            data.forEach((val, idx) => {
                html += `<tr><td style="width:30px;color:var(--text-secondary)">${idx}</td><td>${formatComplexValue(val)}</td></tr>`;
            });
            html += '</tbody></table>';
            return html;
        }
    } else {
        // Check if it is a "Map" of objects (values are consistent objects)
        const values = Object.values(data);
        const keys = Object.keys(data);
        
        // Relaxed Heuristic: If ANY value is an object (non-array), treat as potentially a Map Table
        // We will collect all keys from all object-values.
        const objectValues = values.filter(v => typeof v === 'object' && v !== null && !Array.isArray(v));
        
        if (objectValues.length > 0) {
             // It has some object children. Let's try to display as a Matrix.
             // We inject the key as the first column.
             const tableRows = keys.map(k => {
                 const val = data[k];
                 if (typeof val === 'object' && val !== null && !Array.isArray(val)) {
                     return { __key__: k, ...val };
                 } else {
                     // For non-object values, we put them in a special 'Value' column or similar?
                     // Or just leave them empty for other columns?
                     // Let's create a row that has __key__ and a "Value" property for the primitive?
                     // If we mix primitives and objects, headers will be: (Key), col1, col2, ...
                     // The primitive value won't fit in col1/col2.
                     // Let's add a "Value" column for non-object matches?
                     // Actually, if we just spread it, it won't have keys.
                     // Simple solution: If it's a mixed bag, we might default to Key-Value for safety.
                     // But user asked for "generic".
                     // Let's try to map it:
                     return { __key__: k, _primitive_value_: val };
                 }
             });
             
            const colKeys = new Set();
            colKeys.add('__key__'); 
            
            // Collect keys only from the object items
            objectValues.forEach(item => Object.keys(item).forEach(k => colKeys.add(k)));
            
            // If we have mixed primitives, add a column for them?
            if (objectValues.length < values.length) {
                // We have some primitives
                // Let's map them to a "Value" column?
                // Or maybe just let them show up?
                // The _primitive_value_ key handles this.
                // But we don't want to show _primitive_value_ column if it's empty?
                // Let's add it to headers if needed.
                colKeys.add('_primitive_value_');
            }

            const headers = Array.from(colKeys).filter(k => k !== '_primitive_value_' || objectValues.length < values.length);
            
            let html = '<table class="nested-table"><thead><tr>';
            headers.forEach(h => {
                let label = h;
                if (h === '__key__') label = '(Key)';
                if (h === '_primitive_value_') label = 'Value';
                html += `<th>${label}</th>`;
            });
            html += '</tr></thead><tbody>';
            
            tableRows.forEach(row => {
                html += '<tr>';
                headers.forEach(h => {
                    let val;
                    if (h === '_primitive_value_') {
                        // Special handling for the primitive wrapper
                        val = row._primitive_value_;
                    } else {
                        val = row[h];
                    }
                    
                    // If undefined and we are in a primitive wrapper row, we shouldn't show anything?
                    // Actually row[h] works fine.
                    
                    html += `<td>${formatComplexValue(val)}</td>`;
                });
                html += '</tr>';
            });
            html += '</tbody></table>';
            return html;
        }

        // Fallback: Object - Key/Value table
        let html = '<table class="nested-table"><tbody>';
        Object.entries(data).forEach(([k, v]) => {
            html += `<tr><th style="width:30%">${k}</th><td>${formatComplexValue(v)}</td></tr>`;
        });
        html += '</tbody></table>';
        return html;
    }
}

// Global function for toggle
window.toggleNested = function(id, headerEl) {
    const el = document.getElementById(id);
    const btn = headerEl.querySelector('.btn-expand');
    if (el.classList.contains('hidden')) {
        el.classList.remove('hidden');
        btn.classList.add('expanded');
    } else {
        el.classList.add('hidden');
        btn.classList.remove('expanded');
    }
    // Prevent bubbling if needed, though click is on container
    if(window.event) window.event.stopPropagation();
}

function formatValueSimple(value) {
    // Upgraded to use the complex formatter
    return formatComplexValue(value);
}

function getType(value) {
    if (value === null) return 'null';
    if (Array.isArray(value)) return `Array(${value.length})`;
    return typeof value;
}

function syntaxHighlight(json) {
    json = json.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return json.replace(/("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g, function (match) {
        let cls = 'tree-number';
        if (/^"/.test(match)) {
            if (/:$/.test(match)) {
                cls = 'tree-key';
            } else {
                cls = 'tree-string';
            }
        } else if (/true|false/.test(match)) {
            cls = 'tree-boolean';
        } else if (/null/.test(match)) {
            cls = 'tree-null';
        }
        return '<span class="' + cls + '">' + match + '</span>';
    });
}