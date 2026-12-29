// OrcaSlicer system presets for a 0.4 mm nozzle and textured PEI plate.
// Each pair gives the first layer and subsequent layers in °C. Chamber
// temperature appears only for profiles with active chamber control.
// Follow each file’s inherits key, preferring the nearest explicit setting.
// P1S profiles use BBL base files. Creator 5 Pro profiles use @System
// parents in OrcaFilamentLibrary and Flashforge material defaults.
// The Flashforge ASA Basic profile inherits Generic ABS @System.
const repository = 'https://github.com/OrcaSlicer/OrcaSlicer'
const commit = '35a50fd39bcd287c49a86a6432d38be623008f4f'
export const presetSource = `${repository}/tree/${commit}/resources/profiles`

function source(vendor, filename) {
  return `${repository}/blob/${commit}/resources/profiles/${vendor}/filament/${encodeURIComponent(filename)}.json`
}

function generic(name, nozzle, bed) {
  return { name, nozzle, bed, url: source('BBL', name) }
}

function flashforge(name, nozzle, bed) {
  return { name, nozzle, bed, url: source('Flashforge', name + ' @FF C5P') }
}

export const presets = {
  p1s: [
    generic('Generic PLA', [220, 220], [55, 55]),
    generic('Generic PETG', [255, 255], [70, 70]),
    generic('Generic ABS', [260, 270], [90, 90]),
    generic('Generic ASA', [260, 260], [100, 100]),
    generic('Generic TPU', [240, 240], [35, 35]),
  ],
  'creator-5-pro': [
    flashforge('Flashforge PLA Basic', [205, 210], [55, 60]),
    flashforge('Flashforge PETG Pro', [240, 235], [85, 85]),
    { ...flashforge('Flashforge ABS Basic', [265, 270], [110, 110]), chamber: 60 },
    { ...flashforge('Flashforge ASA Basic', [265, 270], [110, 110]), chamber: 60 },
    flashforge('Flashforge TPU-95A', [230, 230], [60, 60]),
  ],
}
