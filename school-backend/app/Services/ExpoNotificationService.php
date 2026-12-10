<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class ExpoNotificationService
{
    protected $url = 'https://exp.host/--/api/v2/push/send';

    /**
     * Human-readable reason for the most recent failure, if any.
     */
    public ?string $lastError = null;

    /**
     * Send a notification to one or more users.
     *
     * @param string|array $to Single Expo push token or array of tokens
     * @param string $title
     * @param string $body
     * @param array $data Optional data payload
     * @return bool
     */
    public function send($to, $title, $body, $data = [])
    {
        $recipients = is_array($to) ? $to : (empty($to) ? [] : [$to]);

        if (empty($recipients)) {
            return false;
        }

        $messages = [];
        foreach ($recipients as $recipient) {
            if (empty($recipient)) continue;

            $message = [
                'to' => $recipient,
                'title' => $title,
                'body' => $body,
                'sound' => 'default',
                'priority' => 'high',
                'channelId' => 'default',
            ];

            // Add root-level image for Android notification preview
            if (!empty($data['image']) && !str_starts_with($data['image'], 'data:')) {
                $message['image'] = $data['image'];
            }

            if (!empty($data)) {
                $sanitizedData = (array) $data;
                
                // Expo rejects very large payloads. Remove base64 strings if accidentally passed.
                foreach ($sanitizedData as $key => $value) {
                    if (is_string($value) && str_starts_with($value, 'data:')) {
                        unset($sanitizedData[$key]);
                    }
                }

                // Add standard image keys for cross-platform compatibility
                if (!empty($data['image'])) {
                    $sanitizedData['image'] = $data['image'];
                    $sanitizedData['picture'] = $data['image'];
                    $sanitizedData['url'] = $data['image'];
                }

                // Force data to be a JSON object (record)
                $message['data'] = (object) $sanitizedData;

                // iOS-specific attachments for rich notifications (images)
                if (!empty($data['image']) && !str_starts_with($data['image'], 'data:')) {
                    $message['attachments'] = [
                        [
                            'url' => $data['image'],
                            'type' => 'image',
                        ]
                    ];
                    $message['mutableContent'] = true;
                }
            }

            $messages[] = $message;
        }

        if (empty($messages)) {
            return false;
        }

        try {
            $response = Http::timeout(15)->post($this->url, $messages);

            if (!$response->successful()) {
                $this->lastError = 'Expo HTTP ' . $response->status() . ': '
                    . ($response->json('errors.0.message') ?? $response->body());
                Log::error('Expo Notification Error: ' . $this->lastError, (array) ($response->json() ?: []));
                return false;
            }

            // Expo returns HTTP 200 even when individual tickets fail. Inspect
            // the ticket status so callers get an honest success/failure value.
            $ticketError = $this->extractTicketErrors((array) $response->json());
            if ($ticketError !== null) {
                $this->lastError = $ticketError;
                Log::error('Expo Notification Ticket Error: ' . $ticketError, (array) ($response->json() ?: []));
                return false;
            }

            return true;
        } catch (\Exception $e) {
            $this->lastError = $e->getMessage();
            Log::error('Expo Notification Exception: ' . $e->getMessage());
            return false;
        }
    }

    /**
     * Send a pre-built batch of Expo push messages in a single request.
     * Each item must contain at least: to, title, body.
     *
     * @return bool True only when every message was accepted by Expo.
     */
    public function sendBatch(array $messages): bool
    {
        $results = $this->sendBatchDetailed($messages);

        if (empty($results)) {
            return false;
        }

        foreach ($results as $result) {
            if (!$result['ok']) {
                return false;
            }
        }

        return true;
    }

    /**
     * Send a batch and return a per-message result, indexed exactly like the
     * input array. Used to mark only the successfully delivered students.
     *
     * @return array<int, array{ok: bool, error: ?string}>
     */
    public function sendBatchDetailed(array $messages): array
    {
        $messages = array_values($messages);
        $results = [];

        if (empty($messages)) {
            return $results;
        }

        foreach ($messages as $index => $message) {
            $results[$index] = ['ok' => false, 'error' => 'Notification was not sent.'];
        }

        try {
            $response = Http::timeout(15)->post($this->url, $messages);

            if (!$response->successful()) {
                $error = 'Expo HTTP ' . $response->status() . ': '
                    . ($response->json('errors.0.message') ?? $response->body());
                $this->lastError = $error;
                Log::error('Expo Batch Notification Error: ' . $error, (array) ($response->json() ?: []));

                foreach ($results as $index => $result) {
                    $results[$index]['error'] = $error;
                }

                return $results;
            }

            $tickets = $response->json('data');
            if (!is_array($tickets)) {
                $tickets = [];
            }
            // A single message may come back as one ticket object.
            if (isset($tickets['status'])) {
                $tickets = [$tickets];
            }

            foreach ($messages as $index => $message) {
                $ticket = $tickets[$index] ?? null;

                if (is_array($ticket) && ($ticket['status'] ?? '') === 'ok') {
                    $results[$index] = ['ok' => true, 'error' => null];
                } else {
                    $results[$index] = [
                        'ok' => false,
                        'error' => is_array($ticket)
                            ? ($ticket['message'] ?? ($ticket['details']['error'] ?? 'Unknown push error'))
                            : 'Expo returned no ticket for this message.',
                    ];
                }
            }

            $errors = array_filter(array_column($results, 'error'));
            if (!empty($errors)) {
                $this->lastError = implode('; ', array_unique($errors));
            }

            return $results;
        } catch (\Exception $e) {
            $this->lastError = $e->getMessage();
            Log::error('Expo Batch Notification Exception: ' . $e->getMessage());

            foreach ($results as $index => $result) {
                $results[$index]['error'] = $e->getMessage();
            }

            return $results;
        }
    }

    /**
     * Extract the first useful error message from an Expo ticket response.
     */
    protected function extractTicketErrors(array $json): ?string
    {
        $tickets = $json['data'] ?? null;

        if (!is_array($tickets)) {
            return $json['errors'][0]['message'] ?? null;
        }

        // A single message may come back as one ticket object.
        if (isset($tickets['status'])) {
            $tickets = [$tickets];
        }

        $errors = [];
        foreach ($tickets as $ticket) {
            if (is_array($ticket) && ($ticket['status'] ?? '') === 'error') {
                $errors[] = $ticket['message'] ?? ($ticket['details']['error'] ?? 'Unknown push error');
            }
        }

        return $errors ? implode('; ', array_unique($errors)) : null;
    }

    /**
     * Public wrapper around the per-user preference check.
     */
    public function canNotify($user, $type = null): bool
    {
        return $this->shouldNotify($user, $type);
    }

    /**
     * Send notification to a specific user by their ID.
     */
    public function notifyUser($userId, $title, $body, $data = [], $type = null, $excludeSelf = true)
    {
        // Try to find user by primary key (ID)
        $user = \App\Models\User::find($userId);

        // If not found, try searching by the custom 'student_id' field
        if (!$user) {
            $user = \App\Models\User::where('student_id', $userId)->first();
        }

        if ($user && $user->push_token) {
            if ($excludeSelf && auth()->check() && (string) $user->id === (string) auth()->id()) {
                return false;
            }
            // Check settings
            if (!$this->shouldNotify($user, $type)) {
                return false;
            }
            return $this->send($user->push_token, $title, $body, $data);
        }
        return false;
    }

    /**
     * Send notification to all users of a specific role.
     */
    public function notifyRole($role, $title, $body, $data = [], $type = null, $excludeSelf = true)
    {
        $actorId = ($excludeSelf && auth()->check()) ? (string) auth()->id() : null;
        $actorToken = ($excludeSelf && auth()->check()) ? auth()->user()?->push_token : null;

        $users = \App\Models\User::where('role', $role)
            ->whereNotNull('push_token')
            ->get();

        $tokens = [];
        foreach ($users as $user) {
            if ($actorId !== null && ((string) $user->id === $actorId || ($actorToken && $user->push_token === $actorToken))) {
                continue;
            }
            if ($this->shouldNotify($user, $type)) {
                $tokens[] = $user->push_token;
            }
        }

        if (empty($tokens))
            return false;

        return $this->send($tokens, $title, $body, $data);
    }

    /**
     * Send notification to everyone.
     */
    public function notifyAll($title, $body, $data = [], $type = null, $excludeSelf = true)
    {
        $actorId = ($excludeSelf && auth()->check()) ? (string) auth()->id() : null;
        $actorToken = ($excludeSelf && auth()->check()) ? auth()->user()?->push_token : null;

        $users = \App\Models\User::whereNotNull('push_token')
            ->get();

        $tokens = [];
        foreach ($users as $user) {
            if ($actorId !== null && ((string) $user->id === $actorId || ($actorToken && $user->push_token === $actorToken))) {
                continue;
            }
            if ($this->shouldNotify($user, $type)) {
                $tokens[] = $user->push_token;
            }
        }

        if (empty($tokens))
            return false;

        return $this->send($tokens, $title, $body, $data);
    }

    /**
     * Check if a user should receive a notification of a certain type
     */
    protected function shouldNotify($user, $type)
    {
        $settings = $user->notification_settings;

        // If no settings saved, default to ON for all
        if (!$settings) {
            return true;
        }

        // Global master toggle
        if (array_key_exists('enabled', $settings) && !filter_var($settings['enabled'], FILTER_VALIDATE_BOOLEAN)) {
            return false;
        }

        // Specific type toggle
        if ($type && array_key_exists($type, $settings) && !filter_var($settings[$type], FILTER_VALIDATE_BOOLEAN)) {
            return false;
        }

        return true;
    }
}
