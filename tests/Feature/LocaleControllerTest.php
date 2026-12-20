<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class LocaleControllerTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_can_switch_to_ukrainian_and_receive_translations(): void
    {
        $this->from('/')
            ->patch(route('locale.update'), ['locale' => 'uk'])
            ->assertRedirect('/');

        $this->assertSame('uk', session('locale'));

        $this->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('locale', 'uk')
                ->where('translations.welcome.sign_in', 'Увійти'));
    }

    public function test_unsupported_locale_is_rejected(): void
    {
        $this->from('/')
            ->patch(route('locale.update'), ['locale' => 'fr'])
            ->assertRedirect('/')
            ->assertSessionHasErrors('locale');

        $this->assertFalse(session()->has('locale'));
    }

    public function test_the_language_of_a_signed_in_user_outlives_the_session(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)->patch(route('locale.update'), ['locale' => 'uk']);
        $this->flushSession();

        $this->actingAs($user->fresh())
            ->get(route('profile.edit'))
            ->assertInertia(fn (Assert $page) => $page->where('locale', 'uk'));
    }
}
