// 25. Everything must go.
// A house clearance. Nothing here is data: the house, the lots and the
// prices are invented. Each tag is drawn as large as its price, and the
// lots are laid out dearest first.
(function () {
  // [lot number, pounds, sticker, sticker small print, what, note]
  var lots = [
    [31, 70, "£70", "by weight", "Ring, gold, 9 carat", "Engraved inside. Will polish out."],
    [2, 60, "£60", "", "Fridge-freezer", "Works. Drawings on the door come off."],
    [7, 45, "£45", "", "Television, 43 inch", "With remote."],
    [8, 35, "£35", "", "Armchair, electric recliner", "One owner."],
    [40, 25, "£25", "", "Lawnmower", "Starts."],
    [29, 20, "£20", "", "Medals, three, with ribbons", "No paperwork."],
    [41, 12, "£12", "", "Stepladder", ""],
    [5, 10, "£10", "", "Dinner service, six place, boxed", "Kept for best. Never used."],
    [19, 8, "£8", "", "Sewing machine in case", "Still threaded."],
    [22, 5, "£5", "", "Mattress, double", "Good on the left side."],
    [24, 4, "£4", "", "Suit, 38 short", "Worn twice."],
    [36, 2, "£2", "each", "Presents, wrapped, two", "Tags say “for Sam”. Contents unknown."],
    [12, 1, "£1", "each", "Picture frames, about thirty", "Photographs come out."],
    [10, 1, "£1", "", "Answering machine", "Tape still in it."],
    [15, 0.5, "50p", "each", "Reading glasses, five pairs", "One from every room."],
    [20, 0.5, "50p", "", "Tin of buttons", ""],
    [4, 0.2, "20p", "", "Recipe book, handwritten", "Some pages stuck together."],
    [3, 0.1, "10p", "", "Mug, “World’s Best Grandad”", "Chipped."],
    [11, 0.1, "10p", "", "Address book, full", "Mostly crossed out."],
    [1, 0.05, "5p", "the lot", "Keys, assorted", "Locks unknown."],
    [9, 0, "free", "", "Piano, upright", "Buyer collects."],
    [42, 0, "free", "", "Tomato plants, six", "Need watering today."],
    [17, 0, "free", "", "Christmas cards, forty years of", ""],
    [26, 0, "free", "", "Diaries, 1971 to 2019", "Take the box."],
    [13, 0, "free", "with any frame", "Photographs, loose", "Four shoeboxes."]
  ];

  var list = document.getElementById("lots");
  var top = Math.log(1 + 70 * 20);
  function el(tag, text) { var e = document.createElement(tag); e.textContent = text; return e; }

  lots.forEach(function (l, i) {
    var li = document.createElement("li");
    li.className = "lot";
    // size by price, on a log scale so that free is still legible
    var s = 0.8 + 0.95 * Math.log(1 + l[1] * 20) / top;
    // a fixed scatter, so the table is the same for everyone
    var r = (((i * 37) % 11) - 5) * 0.55;
    var q = (((i * 53) % 13) - 6) * 2.2;
    li.style.setProperty("--s", s.toFixed(3));
    li.style.setProperty("--r", r.toFixed(2) + "deg");
    li.style.setProperty("--q", q.toFixed(1) + "deg");
    li.appendChild(el("b", "Lot " + l[0]));
    li.appendChild(el("strong", l[4]));
    if (l[5]) li.appendChild(el("span", l[5]));
    var price = el("em", l[2]);
    if (l[3]) price.appendChild(el("small", l[3]));
    li.appendChild(price);
    list.appendChild(li);
  });
})();
