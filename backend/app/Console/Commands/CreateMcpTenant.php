<?php

namespace App\Console\Commands;

use App\Enums\Role;
use App\Models\Building;
use App\Models\User;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

#[Signature('mcp:create-tenant {building-id : ID stavbe za namenski račun}')]
#[Description('Ustvari namenski račun MCP s članstvom najemnika v izbrani stavbi')]
class CreateMcpTenant extends Command
{
    public function handle(): int
    {
        $email = strtolower(trim((string) getenv('BLOCKBOARD_MCP_EMAIL')));
        $password = (string) getenv('BLOCKBOARD_MCP_PASSWORD');
        $validator = Validator::make([
            'building_id' => $this->argument('building-id'),
            'email' => $email,
        ], [
            'building_id' => ['bail', 'required', 'integer', 'min:1', 'exists:buildings,id'],
            'email' => ['bail', 'required', 'email', 'max:255', 'unique:users,email'],
        ]);

        if ($validator->fails()) {
            $this->error($validator->errors()->first());

            return self::FAILURE;
        }

        if (strlen($password) < 16 || strlen($password) > 72 || trim($password) !== $password) {
            $this->error('BLOCKBOARD_MCP_PASSWORD mora imeti od 16 do 72 bajtov in ne sme imeti zunanjih presledkov.');

            return self::FAILURE;
        }

        DB::transaction(function () use ($email, $password): void {
            $building = Building::findOrFail($this->argument('building-id'));
            $user = User::create(['name' => 'BlockBoard MCP', 'email' => $email, 'password' => $password]);
            $user->memberships()->create(['building_id' => $building->id, 'role' => Role::Tenant]);
        });

        $this->info('Namenski račun MCP je ustvarjen.');

        return self::SUCCESS;
    }
}
