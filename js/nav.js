// Site chrome: the nav turns to glass once the page scrolls.
const nav = document.querySelector(".nav");
const onScroll = () => nav?.classList.toggle("scrolled", scrollY > 8);
addEventListener("scroll", onScroll, { passive: true });
onScroll();
