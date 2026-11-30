/* GitHub Pages "/verify/<id>" yo'lini bilmaydi va 404.html ni beradi. Shu yerda QR manzilini verify.html ga yo'naltiramiz. */
(function () { var m = /^\/verify\/([A-Fa-f0-9]{32})\/?$/.exec(location.pathname); if (m) location.replace('/verify.html?id=' + m[1].toLowerCase()); })();
