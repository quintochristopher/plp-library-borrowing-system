<?php

namespace App\Actions\Fortify;

use App\Concerns\PasswordValidationRules;
use App\Concerns\ProfileValidationRules;
use App\Enums\AccountStatus;
use App\Enums\RoleName;
use App\Models\Role;
use App\Models\User;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Laravel\Fortify\Contracts\CreatesNewUsers;

class CreateNewUser implements CreatesNewUsers
{
    use PasswordValidationRules, ProfileValidationRules;

    /**
     * Validate and create a newly registered student/borrower account.
     *
     * Student self-registrations are assigned the `borrower` role and start
     * in `pending` status until reviewed and approved by staff.
     *
     * @param  array<string, string>  $input
     */
    public function create(array $input): User
    {
        $studentId = $input['student_id'] ?? null;
        if (is_string($studentId) && preg_match('/^[0-9]{2}-[0-9]{5}$/', $studentId) === 1) {
            $input['student_id'] = str_replace('-', '', $studentId);
        }

        Validator::make($input, [
            ...$this->profileRules(),
            'student_id' => [
                'required',
                'string',
                'size:7',
                'regex:/^[0-9]{7}$/',
                Rule::unique(User::class, 'student_id'),
            ],
            'password' => $this->passwordRules(),
        ], [
            'student_id.required' => 'Student ID is required.',
            'student_id.size' => 'Must be 7 digits.',
            'student_id.regex' => 'Invalid Student ID.',
            'student_id.unique' => 'Student ID is taken.',
        ])->validate();

        $borrowerRole = Role::firstOrCreate(
            ['name' => RoleName::Borrower->value],
            [
                'display_name' => 'Borrower / Student',
                'description' => 'Can browse the catalog, request physical books, download digital books, and manage borrowing activities.',
            ],
        );

        return User::create([
            'role_id' => $borrowerRole->id,
            'student_id' => trim($input['student_id']),
            'name' => $input['name'],
            'email' => $input['email'],
            'password' => $input['password'],
            'account_status' => AccountStatus::Pending,
        ]);
    }
}
