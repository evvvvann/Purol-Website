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
