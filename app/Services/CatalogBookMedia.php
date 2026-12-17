<?php

namespace App\Services;

use App\Models\Book;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Throwable;

class CatalogBookMedia
{
    public static function hasUploadedCover(Book $book): bool
    {
        return $book->cover_image_path !== null
            && str_starts_with($book->cover_image_path, 'book-covers/'.$book->id.'/');
    }

    /** @param array<string, mixed> $attributes */
    public function save(
        Book $book,
        array $attributes,
        User $uploader,
        ?UploadedFile $cover,
        ?UploadedFile $pdf,
        bool $removeCover,
        bool $removePdf,
    ): void {
        $writtenFiles = [];
        $oldFiles = [];

        try {
            DB::transaction(function () use ($book, $attributes, $uploader, $cover, $pdf, $removeCover, $removePdf, &$writtenFiles, &$oldFiles): void {
                $record = $book->exists ? Book::query()->lockForUpdate()->findOrFail($book->id) : $book;
                $record->fill($attributes)->save();

                if ($cover !== null || $removeCover) {
                    if (self::hasUploadedCover($record)) {
                        $oldFiles['public'] = $record->cover_image_path;
                        $record->cover_image_path = null;
                    }
                    if ($cover !== null) {
                        $writtenFiles['public'] = $this->store($cover, 'book-covers/'.$record->id, 'public', 'cover_image');
                        $record->cover_image_path = $writtenFiles['public'];
                    }
                    $record->save();
                }

                if ($pdf !== null || $removePdf) {
                    $directory = 'book-pdfs/'.$record->id;
                    $previous = $record->digitalFile?->file_path;
                    if ($pdf === null) {
                        $record->digitalFile()->delete();
                    } else {
                        $path = $this->store($pdf, $directory, 'local', 'digital_pdf');
                        $writtenFiles['local'] = $path;
                        $record->digitalFile()->updateOrCreate([], [
                            'original_name' => Str::limit(pathinfo($pdf->getClientOriginalName(), PATHINFO_FILENAME), 251, '').'.pdf',
                            'file_path' => $path,
                            'mime_type' => 'application/pdf',
                            'file_size' => $pdf->getSize(),
                            'uploaded_by' => $uploader->id,
                        ]);
                    }
                    if ($previous !== null && str_starts_with($previous, $directory.'/')) {
                        $oldFiles['local'] = $previous;
                    }
                }
            });
        } catch (Throwable $exception) {
            foreach ($writtenFiles as $disk => $path) {
                Storage::disk($disk)->delete($path);
            }

            throw $exception;
        }

        foreach ($oldFiles as $disk => $path) {
            Storage::disk($disk)->delete($path);
        }
    }

    public function deleteArchived(Book $book): void
    {
        DB::transaction(function () use ($book): void {
            $record = Book::query()->lockForUpdate()->findOrFail($book->id);
            if (! $record->is_archived) {
                throw ValidationException::withMessages(['book' => 'Archive this book before permanently deleting it.']);
            }

            if (! Book::query()->whereKey($record->id)->withoutBorrowingOrUsageHistory()->exists()) {
                throw ValidationException::withMessages(['book' => 'Books with borrowing or usage history cannot be permanently deleted.']);
            }

            $cover = self::hasUploadedCover($record) ? $record->cover_image_path : null;
            $pdf = $record->digitalFile?->file_path;
            $record->forceDelete();

            DB::afterCommit(function () use ($record, $cover, $pdf): void {
                if ($cover !== null) {
                    Storage::disk('public')->delete($cover);
                }

                if ($pdf !== null && str_starts_with($pdf, 'book-pdfs/'.$record->id.'/')) {
                    Storage::disk('local')->delete($pdf);
                }
            });
        });
    }

    private function store(UploadedFile $file, string $directory, string $disk, string $field): string
    {
        $path = $file->store($directory, $disk);
        if ($path === false) {
            throw ValidationException::withMessages([$field => 'Unable to save the uploaded file. Please try again.']);
        }

        return $path;
    }
}
