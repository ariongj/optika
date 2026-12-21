<?php
// php server/tests/data-dir.php — which folder holds the shop's database (api/lib/store.php, mv_data_dir). Works in a
// temporary copy of the API; every case runs in its own PHP process because the answer is remembered per request.
declare(strict_types=1);
if (($argv[1] ?? '') === 'probe') {
    require $argv[2] . '/lib/core.php';
    require $argv[2] . '/lib/store.php';
    echo mv_data_dir();
    exit;
}
$root = str_replace('\\', '/', sys_get_temp_dir()) . '/mv-data-dir-' . bin2hex(random_bytes(4));
$api = "$root/public_html/api";
mkdir("$api/lib", 0750, true);
foreach (['core.php', 'store.php'] as $f) copy(dirname(__DIR__) . "/api/lib/$f", "$api/lib/$f");
$main = "$root/miftari-vision-data";
$spare = "$api/storage";
$n = $bad = 0;
$is = function (string $name, string $want) use ($api, $root, &$n, &$bad) {
    $got = trim((string) shell_exec(escapeshellarg(PHP_BINARY) . ' ' . escapeshellarg(__FILE__) . ' probe ' . escapeshellarg($api)));
    $ok = str_contains($got, $want);
    $n++;
    if (!$ok) $bad++;
    echo $ok ? 'ok   ' : 'FAIL ', $name, $ok ? '' : ' — ' . str_replace($root, '', $got), "\n";
};
$is('new shop: the folder beside public_html', $main);
@mkdir($spare);
touch("$spare/miftari-vision.sqlite");
$is('the database is in the API folder: it stays there, although the other folder could be used now', $spare);
touch("$main/miftari-vision.sqlite");
$is('a database in both: the one beside public_html', $main);
file_put_contents("$api/config.php", '<?php return ' . var_export(['data_dir' => "$root/own"], true) . ';');
$is('a folder named in config.php', "$root/own");
file_put_contents("$root/file", '');
file_put_contents("$api/config.php", '<?php return ' . var_export(['data_dir' => "$root/file/x"], true) . ';');
$is('a folder named in config.php that cannot be made: an error, never another folder', 'storage_unavailable');
$it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($root, FilesystemIterator::SKIP_DOTS), RecursiveIteratorIterator::CHILD_FIRST);
foreach ($it as $f) $f->isDir() ? rmdir($f->getPathname()) : unlink($f->getPathname());
rmdir($root);
echo $n - $bad, "/$n passed\n";
exit($bad ? 1 : 0);
