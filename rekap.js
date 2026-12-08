/* ===== rekap ===== */

    function filterPeriod() {
      const val = document.getElementById('period-filter').value;
      const items = document.querySelectorAll('#rekap-list article');
      let visible = 0;
      items.forEach(item => {
        const match = val === 'all' || item.dataset.status === val;
        item.classList.toggle('hidden', !match);
        if (match) visible++;
      });
      document.getElementById('row-count-label').textContent = `${visible} entri ditampilkan`;
    }

    function triggerExcelExport() {
      const fb = document.getElementById('export-feedback');
      fb.classList.remove('hidden');
    }

    function openPrintPreview() {
      document.getElementById('print-modal').classList.remove('hidden');
    }

    function closePrintPreview() {
      document.getElementById('print-modal').classList.add('hidden');
    }
