(function () {
  if (typeof window.appendBrand !== 'function') {
    window.appendBrand = function (filename) {
      return filename;
    };
  }

  if (typeof window.showLoading !== 'function') {
    window.showLoading = function () {};
  }

  if (typeof window.showSpinner !== 'function') {
    window.showSpinner = function () {};
  }

  if (typeof window.hideSpinner !== 'function') {
    window.hideSpinner = function () {};
  }
})();
