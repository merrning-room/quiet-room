/* Quiet Room — pembaca data yang tersimpan di aplikasi ini sendiri (Al-Qur'an, tafsir, hadits, doa, daftar kota).
   File .bin adalah JSON yang dipadatkan (gzip). Tidak ada data yang diambil dari situs lain. Asal teks: lihat SUMBER.md. */
(function () {
  'use strict';
  var mem = {};
  function load(name) {
    if (mem[name]) return mem[name];
    var p = fetch(name).then(function (r) {
      if (!r.ok) throw new Error('file ' + name + ' belum ada di aplikasi');
      if (!/\.bin$/.test(name)) return r.json();
      return r.arrayBuffer().then(function (buf) {
        var b = new Uint8Array(buf);
        if (b[0] !== 0x1f || b[1] !== 0x8b) return JSON.parse(new TextDecoder().decode(b));
        if (!('DecompressionStream' in window)) throw new Error('browser perlu diperbarui');
        return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
      });
    });
    mem[name] = p; p.catch(function () { delete mem[name]; });
    return p;
  }
  /* Hanya satu kitab hadits yang ditahan di memori supaya HP tetap ringan. */
  function drop(re) { Object.keys(mem).forEach(function (k) { if (re.test(k)) delete mem[k]; }); }
  window.QR_ISI = {load: load, drop: drop};
  /* Hapus simpanan lama yang dulu diunduh dari situs lain. */
  try {
    for (var i = localStorage.length - 1; i >= 0; i--) { var k = localStorage.key(i); if (/^quietroom\.(surat\.v1|nawawi\.v1|doa\.v1|ayatcover\.v1|kabkota\.|jadwal\.)/.test(k)) localStorage.removeItem(k); }
  } catch (e) {}
})();
