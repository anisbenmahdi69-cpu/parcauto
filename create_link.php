<?php
$source = '/home/elbiometriasolut/laravel_apps/parc_auto/storage/app/public';
$link = '/home/elbiometriasolut/public_html/parc_auto/storage';

echo "<h3>🔍 Diagnostic complet</h3>";
echo "Source existe ? " . (is_dir($source) ? "✅ OUI" : "❌ NON") . "<br>";
echo "Lien/Dossier existe ? " . (file_exists($link) ? "✅ OUI" : "❌ NON") . "<br>";
echo "C'est un symlink ? " . (is_link($link) ? "✅ OUI (déjà un symlink)" : "❌ NON") . "<br>";
echo "C'est un vrai dossier ? " . (is_dir($link) && !is_link($link) ? "⚠️ OUI (dossier réel)" : "NON") . "<br>";

// Cas 1 : c'est déjà un symlink valide
if (is_link($link)) {
    echo "<br>✅ Un symlink existe déjà. Cible : " . readlink($link);
    exit;
}

// Cas 2 : c'est un vrai dossier → on tente de le supprimer
if (is_dir($link) && !is_link($link)) {
    echo "<br>⚠️ Un vrai dossier existe, tentative de suppression...<br>";
    if (!deleteDir($link)) {
        echo "❌ Impossible de supprimer le dossier (peut-être non vide ou permissions insuffisantes).<br>";
        echo "➡️ Supprime-le manuellement via SSH : <code>rm -rf $link</code>";
        exit;
    }
    echo "✅ Dossier supprimé.<br>";
}

// Cas 3 : création du symlink
if (!file_exists($link) && !is_link($link)) {
    if (symlink($source, $link)) {
        echo "<br>✅ Symlink créé avec succès !<br>";
        echo "🔗 " . $link . " → " . $source;
    } else {
        $err = error_get_last();
        echo "<br>❌ Échec de la création du symlink.<br>";
        echo "Erreur : " . ($err ? $err['message'] : 'inconnue');
    }
}

// Fonction récursive pour supprimer un dossier
function deleteDir($dir) {
    if (!is_dir($dir)) return false;
    $items = scandir($dir);
    foreach ($items as $item) {
        if ($item === '.' || $item === '..') continue;
        $path = $dir . DIRECTORY_SEPARATOR . $item;
        if (is_dir($path) && !is_link($path)) {
            deleteDir($path);
        } else {
            unlink($path);
        }
    }
    return rmdir($dir);
}
?>