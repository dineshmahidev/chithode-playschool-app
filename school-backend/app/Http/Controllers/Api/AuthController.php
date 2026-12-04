<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        $request->validate([
            'username' => 'required|string',
            'password' => 'required',
        ]);

        $user = User::where('username', $request->username)
            ->orWhere('email', $request->username)
            ->first();

        if ($user && Hash::check($request->password, $user->password)) {
            // Limit to 4 devices: delete oldest token if limit reached
            if ($user->tokens()->count() >= 4) {
                $user->tokens()->latest()->skip(3)->each(function($token) {
                    $token->delete();
                });
            }

            $token = $user->createToken('auth_token')->plainTextToken;


            return response()->json([
                'access_token' => $token,
                'token_type' => 'Bearer',
                'user' => $user
            ]);
        }

        return response()->json(['message' => 'Invalid credentials'], 401);
    }

    /**
     * Self-service password reset.
     * Email delivery is not available in this deployment, so the account is
     * verified with the username and the date of birth held on record.
     */
    public function resetPassword(Request $request)
    {
        $validated = $request->validate([
            'username' => 'required|string',
            'date_of_birth' => 'required|date',
            'password' => 'required|string|min:6|confirmed',
        ]);

        $user = User::where('username', $validated['username'])
            ->orWhere('email', $validated['username'])
            ->first();

        $dobMatches = $user && $user->date_of_birth
            && \Illuminate\Support\Carbon::parse($user->date_of_birth)->toDateString()
                === \Illuminate\Support\Carbon::parse($validated['date_of_birth'])->toDateString();

        // Same message for unknown user and wrong date, so accounts cannot be probed
        if (!$dobMatches) {
            return response()->json([
                'message' => 'We could not verify that username and date of birth. Please contact the school office.',
            ], 422);
        }

        $user->password = $validated['password'];
        $user->save();

        // Force a fresh login on every device
        $user->tokens()->delete();

        return response()->json(['message' => 'Password updated. Please sign in with your new password.']);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();
        return response()->json(['message' => 'Logged out']);
    }

    public function me(Request $request)
    {
        return response()->json($request->user());
    }

    public function updatePushToken(Request $request)
    {
        $request->validate([
            'push_token' => 'required|string',
        ]);

        $user = $request->user();
        $user->push_token = $request->push_token;
        $user->save();

        return response()->json(['message' => 'Push token updated successfully']);
    }

    public function updateNotificationSettings(Request $request)
    {
        $request->validate([
            'settings' => 'required|array',
        ]);

        $user = $request->user();
        $user->notification_settings = $request->settings;
        $user->save();

        return response()->json([
            'message' => 'Notification settings updated successfully',
            'settings' => $user->notification_settings
        ]);
    }
}
