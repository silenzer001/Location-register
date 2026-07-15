// Start Map (centered in Bangkok)
const map = L.map('map').setView([13.7563, 100.5018], 13);

L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
    attribution: 'Tiles © Esri — Source: Esri, DeLorme, NAVTEQ, USGS, Intermap, iPC, NRCAN, Esri Japan, METI, Esri China (Hong Kong), Esri (Thailand), TomTom'
}).addTo(map);

let places = JSON.parse(localStorage.getItem('map_places')) || [];
let markers = [];
let editingId = null;

// Collapsible Form Toggle
function toggleForm() {
    const form = document.getElementById('formContainer');
    const toggleBtn = document.getElementById('btnToggleForm');

    if (form.style.display === "none") {
        form.style.display = "block";
        toggleBtn.innerText = "➖ ปิด";
        toggleBtn.style.backgroundColor = "#4e4e4e";
    } else {
        form.style.display = "none";
        toggleBtn.innerText = "➕ บันทึกข้อมูลสถานที่";
        toggleBtn.style.backgroundColor = "#4f46e5";
        clearForm();
    }
}

// Redraw UI Components
function updateUI() {
  // 💡 Add this block at the very start of updateUI() to build auto-suggestions:
    const datalist = document.getElementById('categorySuggestions');
    if (datalist) {
        const uniqueCategories = [...new Set(places.map(p => p.category).filter(Boolean))];
        datalist.innerHTML = uniqueCategories.map(cat => `<option value="${cat}">`).join('');
    }

    markers.forEach(m => map.removeLayer(m));
    markers = [];

    const listElement = document.getElementById('placesList');
    listElement.innerHTML = '';

    places.forEach(place => {
        // 1. Add Category Emoji/Text to map markers
        const categoryLabel = place.category || 'ไม่ได้ระบุหมวดหมู่';
        let popupContent = `<b>${place.title}</b> <span style="font-size:11px; color:#666;">(${categoryLabel})</span>`;
        if (place.description) {
            popupContent += `<br><i style="font-size:12px; color:#555;">${place.description}</i>`;
        }

        const marker = L.marker([place.lat, place.lng]).addTo(map)
            .bindPopup(popupContent);
        markers.push(marker);

        const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${place.lat},${place.lng}`;

        const item = document.createElement('div');
        item.className = 'place-item';

        let descHTML = '';
        if (place.description) {
            descHTML = `<div class="description-text">${place.description}</div>`;
        }

        // 2. Add Category Badge to list item view
        item.innerHTML = `
            <strong>📍 ${place.title}</strong> <span class="category-badge">${categoryLabel}</span><br>
            <small>Lat: ${place.lat.toFixed(4)}, Lng: ${place.lng.toFixed(4)}</small>
            ${descHTML}
            <div class="item-actions">
                <a href="${googleMapsUrl}" target="_blank">เปิด Google Maps ↗</a>
                <a href="#" class="action-edit" onclick="startEdit('${place.id}', event)">✏️ แก้ไข</a>
                <a href="#" class="action-delete" onclick="deletePlace('${place.id}', event)">🗑️ ลบ</a>
            </div>
        `;

        item.addEventListener('click', function(event) {
            if (event.target.tagName === 'A' || event.target.classList.contains('action-edit') || event.target.classList.contains('action-delete')) return;
            map.setView([place.lat, place.lng], 16, { animate: true });
            marker.openPopup();
            // On mobile, scroll map back to top of viewport smoothly
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });

        listElement.appendChild(item);
    });

    localStorage.setItem('map_places', JSON.stringify(places));
}

// Map clicks auto-fill the coordinates
map.on('click', function(e) {
    // Open the form if it is closed
    const form = document.getElementById('formContainer');
    if (form.style.display === "none") {
        toggleForm();
    }

    document.getElementById('manualLat').value = e.latlng.lat;
    document.getElementById('manualLng').value = e.latlng.lng;
    document.getElementById('manualTitle').focus();
});

function savePlace() {
    const titleInput = document.getElementById('manualTitle');
    const latInput = document.getElementById('manualLat');
    const lngInput = document.getElementById('manualLng');
    const descInput = document.getElementById('manualDesc');
    const categoryInput = document.getElementById('manualCategory');

    const title = titleInput.value.trim();
    const lat = parseFloat(latInput.value);
    const lng = parseFloat(lngInput.value);
    const description = descInput.value.trim();
    const category = categoryInput.value.trim() || 'Unassigned'; // 👈 Cleans up manual typing

    if (!title || isNaN(lat) || isNaN(lng)) {
        alert("กรุณากรอกข้อมูลให้ครบถ้วน");
        return;
    }

    if (editingId) {
        const idx = places.findIndex(p => p.id === editingId);
        if (idx !== -1) {
            places[idx].title = title;
            places[idx].lat = lat;
            places[idx].lng = lng;
            places[idx].description = description;
            places[idx].category = category; // 👈 Add this line
        }
    } else {
        const newPlace = {
            id: Date.now().toString(),
            title: title,
            lat: lat,
            lng: lng,
            description: description,
            category: category // 👈 Add this line
        };
        places.push(newPlace);
    }

    clearForm();
    toggleForm();
    updateUI();
}

function startEdit(id, event) {
    event.stopPropagation();
    const place = places.find(p => p.id === id);
    if (!place) return;

    editingId = id;

    const form = document.getElementById('formContainer');
    if (form.style.display === "none") {
        toggleForm();
    }

    document.getElementById('manualTitle').value = place.title;
    document.getElementById('manualLat').value = place.lat;
    document.getElementById('manualLng').value = place.lng;
    document.getElementById('manualDesc').value = place.description || '';
    document.getElementById('manualCategory').value = place.category || '';

    document.getElementById('formTitle').innerText = "✏️ แก้ไขข้อมูล";
    document.getElementById('btnSubmit').innerText = "🔄 อัปเดตข้อมูล";
    document.getElementById('btnSubmit').style.backgroundColor = "#e67e22";
    document.getElementById('btnCancel').style.display = "inline-block";

    document.getElementById('formContainer').scrollIntoView({ behavior: 'smooth' });
}

function deletePlace(id, event) {
    event.stopPropagation();
    const place = places.find(p => p.id === id);
    if (!place) return;

    if (confirm(`ต้องการลบข้อมูลสถานที่ "${place.title}" ใช่หรือไม่ ?`)) {
        places = places.filter(p => p.id !== id);
        if (editingId === id) clearForm();
        updateUI();
    }
}

function clearForm() {
    editingId = null;
    document.getElementById('manualTitle').value = '';
    document.getElementById('manualLat').value = '';
    document.getElementById('manualLng').value = '';
    document.getElementById('manualDesc').value = '';
    document.getElementById('manualCategory').value = '';

    document.getElementById('formTitle').innerText = "📝 ข้อมูลสถานที่";
    document.getElementById('btnSubmit').innerText = "💾 บันทึกข้อมูล";
    document.getElementById('btnSubmit').style.backgroundColor = "#00cc66";
    document.getElementById('btnCancel').style.display = "none";
}

// Clean up Leaflet sizing glitches when window sizes shift
window.addEventListener('resize', () => {
    map.invalidateSize();
});

// JSON and CSV Import logic
function importData(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        const fileContent = e.target.result;
        let importedPlaces = [];

        try {
            if (file.name.endsWith('.json')) {
                importedPlaces = JSON.parse(fileContent);
            } else if (file.name.endsWith('.csv')) {
                importedPlaces = parseCSV(fileContent);
            }

            let addedCount = 0;
            importedPlaces.forEach(imp => {
                if (!places.some(p => p.id.toString() === imp.id.toString())) {
                    places.push({
                        id: imp.id,
                        title: imp.title,
                        lat: parseFloat(imp.lat),
                        lng: parseFloat(imp.lng),
                        description: imp.description || ''
                    });
                    addedCount++;
                }
            });

            alert(`นำเข้าข้อมูลสถานที่ ${addedCount} เรียบร้อย!`);
            updateUI();
        } catch (err) {
            alert("ไฟล์ไม่ถูกต้อง กรุณาตรวจสอบหัวข้อคอลัมน์: id, title, lat, lng, description");
            console.error(err);
        }
        event.target.value = '';
    };
    reader.readAsText(file);
}

function parseCSV(csvText) {
    const lines = csvText.split('\n');
    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());

    const idIndex = headers.indexOf('id');
    const titleIndex = headers.indexOf('title');
    const latIndex = headers.indexOf('lat');
    const lngIndex = headers.indexOf('lng');
    const descIndex = headers.indexOf('description');

    if (idIndex === -1 || titleIndex === -1 || latIndex === -1 || lngIndex === -1) {
        throw new Error("Missing required headers: id, title, lat, lng");
    }

    const results = [];
    for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;

        const columns = line.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/);
        if (columns.length < 4) continue;

        const cleanTitle = columns[titleIndex].replace(/^"|"$/g, '').trim();
        let cleanDesc = '';
        if (descIndex !== -1 && columns[descIndex]) {
            cleanDesc = columns[descIndex].replace(/^"|"$/g, '').trim();
        }

        results.push({
            id: columns[idIndex].trim(),
            title: cleanTitle,
            lat: parseFloat(columns[latIndex]),
            lng: parseFloat(columns[lngIndex]),
            description: cleanDesc
        });
    }
    return results;
}

function exportData() {
    if (places.length === 0) {
        alert("ยังไม่มีข้อมูลสถานที่!");
        return;
    }
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(places));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", "map_locations.json");
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
}

// 📍 ฟังก์ชันค้นหาตำแหน่งปัจจุบันด้วยระบบ GPS ของตัวเครื่อง
function locateUser() {
    if (!navigator.geolocation) {
        alert("เบราว์เซอร์ของคุณไม่รองรับการระบุตำแหน่ง GPS");
        return;
    }

    // เรียกเปิดสิทธิ์และดึงค่าพิกัดความแม่นยำสูง
    navigator.geolocation.getCurrentPosition(
        function(position) {
            const lat = position.coords.latitude;
            const lng = position.coords.longitude;

            // 1. เลื่อนแผนที่ไปยังตำแหน่งปัจจุบันและซูมเข้าไปใกล้ขีดสุด (ระดับ 17)
            map.setView([lat, lng], 17, { animate: true });

            // 2. แสดงป๊อปอัปชั่วคราวบอกตำแหน่งปัจจุบันของคุณ
            L.popup()
                .setLatLng([lat, lng])
                .setContent("<b>📍 คุณอยู่ที่นี่ในปัจจุบัน</b>")
                .openOn(map);

            // 3. เปิดฟอร์มกรอกข้อมูลอัตโนมัติ (หากฟอร์มปิดอยู่)
            const form = document.getElementById('formContainer');
            if (form.style.display === "none") {
                toggleForm();
            }

            // 4. กรอกค่าละติจูด/ลองจิจูดลงในช่องข้อความให้โดยอัตโนมัติ
            document.getElementById('manualLat').value = lat;
            document.getElementById('manualLng').value = lng;
            document.getElementById('manualTitle').focus();
        },
        function(error) {
            // กรณีผู้ใช้กดปฏิเสธสิทธิ์ หรือสัญญาณ GPS ขัดข้อง
            alert("ไม่สามารถเข้าถึงตำแหน่งของคุณได้ กรุณาเปิดสิทธิ์การเข้าถึง GPS ในการตั้งค่าเบราว์เซอร์");
        },
        {
            enableHighAccuracy: true, // บังคับใช้ฮาร์ดแวร์ GPS แทนเสาสัญญาณอินเทอร์เน็ตเพื่อความแม่นยำ
            timeout: 10000            // จำกัดเวลาค้นหา 10 วินาที
        }
    );
}

updateUI();
