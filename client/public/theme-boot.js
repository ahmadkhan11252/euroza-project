(function () {
  try {
    var theme = localStorage.getItem("euroza-theme");
    if (localStorage.getItem("euroza-theme-rev") !== "navy") theme = "navy";
    if (theme !== "original" && theme !== "aesthetic" && theme !== "navy") theme = "navy";
    document.documentElement.setAttribute("data-theme", theme);
  } catch (e) {
    document.documentElement.setAttribute("data-theme", "navy");
  }
})();
