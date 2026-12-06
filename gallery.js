const sliders = document.querySelectorAll(".slider-container");

sliders.forEach(function(container) {

    const slider = container.querySelector(".slider");
    const sliderNav = container.querySelector(".slider-nav");

    sliderNav.addEventListener("click", function(event) {

        const button = event.target.closest("button");

        if (!button) return;

        const items = slider.querySelectorAll(".item");

        if (button.classList.contains("next")) {
            slider.append(items[0]);
        }

        if (button.classList.contains("prev")) {
            slider.prepend(items[items.length - 1]);
        }

    });

});

// ---------- mobile menu ----------
const menuBtn = document.getElementById("menuBtn");
const mainNav = document.querySelector("header nav");

if (menuBtn && mainNav) {
    menuBtn.addEventListener("click", () => {
        const open = mainNav.classList.toggle("open");
        menuBtn.setAttribute("aria-expanded", open);
    });

    // close the menu after tapping a link
    mainNav.addEventListener("click", e => {
        if (e.target.closest("a")) {
            mainNav.classList.remove("open");
            menuBtn.setAttribute("aria-expanded", "false");
        }
    });
}