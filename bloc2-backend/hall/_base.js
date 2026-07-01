export function esc(v) {
    return String(v ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#39;');
}

export function squelette(titre, contenu) {
    return `<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Wakdo arriere - ${esc(titre)}</title>
    <link rel="stylesheet" href="/hall/design/style-arriere.css">
</head>
<body>
${contenu}
</body>
</html>`;
}
