<?php

namespace App\Http\Controllers;

use App\Models\Photo;
use App\Support\ImageOptimizer;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

/** A small copy of a photo for walls and grids, made once and then reused. */
class PhotoThumbController extends Controller
{
    public function __invoke(Photo $photo): BinaryFileResponse
    {
        $source = Storage::disk('public');
        abort_unless($photo->image && $source->exists($photo->image), 404);

        $thumbs = Storage::disk('local');
        // Keyed by the stored path, so a replaced photo gets a new copy.
        $path = 'thumbs/'.md5($photo->image).'.'.pathinfo($photo->image, PATHINFO_EXTENSION);

        if (! $thumbs->exists($path)) {
            $thumbs->put($path, $source->get($photo->image));
            (new ImageOptimizer(maxDimension: 640, jpegQuality: 78))->optimize($path, 'local');
        }

        return response()->file($thumbs->path($path), ['Cache-Control' => 'private, max-age=604800']);
    }
}
