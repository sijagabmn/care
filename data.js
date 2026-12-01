/* Lapisan penyimpanan lokal SIJAGA BMN (localStorage perangkat). */
(function(){
  window.SIJAGAData={
    read(key,fallback){try{const raw=localStorage.getItem(key);return raw===null?fallback:JSON.parse(raw)}catch(e){console.warn("Gagal membaca",key,e);return fallback}},
    write(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true}catch(e){alert("Penyimpanan perangkat penuh. Ekspor Excel/cadangan JSON dulu, lalu hapus foto/data lama.");return false}},
    remove(key){localStorage.removeItem(key)}
  };
})();
