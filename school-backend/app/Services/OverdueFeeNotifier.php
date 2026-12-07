<?php

namespace App\Services;

use App\Models\Fee;
use App\Models\User;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;

class OverdueFeeNotifier
{
    /**
     * Send one consolidated push notification per student that has unpaid
     * fees past their due date. Safe to call often: each student is notified
     * at most once per day, and an optional scan guard avoids repeated work.
     *
     * @return int Number of students notified.
     */
    public function notify(bool $useScanGuard = false, int $limit = 200): int
    {
        $cache = Cache::store('file');
        $today = now()->toDateString();

        if ($useScanGuard) {
            $guard = 'overdue_fee_scan:' . $today;
            if (!$cache->add($guard, true, now()->endOfDay())) {
                return 0;
            }
        }

        $fees = Fee::query()
            ->where('status', 'unpaid')
            ->whereNotNull('due_date')
            ->where('due_date', '<', $today)
            ->orderBy('due_date')
            ->limit($limit)
            ->get();

        if ($fees->isEmpty()) {
            return 0;
        }

        $service = app(ExpoNotificationService::class);
        $messages = [];
        $markKeys = [];

        foreach ($fees->groupBy('student_id') as $studentId => $studentFees) {
            $cacheKey = 'overdue_fee_notice:' . $studentId . ':' . $today;
            if ($cache->has($cacheKey)) {
                continue;
            }

            $user = User::find($studentId) ?: User::where('student_id', $studentId)->first();
            if (!$user || !$user->push_token) {
                continue;
            }
            if (!$service->canNotify($user, 'payment')) {
                continue;
            }

            $count = $studentFees->count();
            $total = $studentFees->sum(fn ($fee) => (float) $fee->amount);
            $oldestDue = $studentFees->min('due_date');
            $daysLate = max(1, (int) floor((strtotime($today) - strtotime($oldestDue)) / 86400));
            $oldestType = $studentFees->first()->type;

            $title = $count > 1 ? 'Overdue Fees Pending' : 'Fee Payment Overdue';
            $body = $count > 1
                ? "You have {$count} overdue fees totaling Rs. " . number_format($total)
                    . ". The oldest is {$daysLate} day(s) late. Please pay soon."
                : "Rs. " . number_format($total) . " for {$oldestType} is overdue by {$daysLate} day(s). Please pay soon.";

            $messages[] = [
                'to' => $user->push_token,
                'title' => $title,
                'body' => $body,
                'sound' => 'default',
                'priority' => 'high',
                'channelId' => 'default',
                'data' => (object) [
                    'screen' => 'myFees',
                    'type' => 'overdue',
                ],
            ];
            $markKeys[] = $cacheKey;
        }

        if (empty($messages)) {
            return 0;
        }

        $results = $service->sendBatchDetailed($messages);

        $sent = 0;
        foreach ($results as $index => $result) {
            if ($result['ok']) {
                if (isset($markKeys[$index])) {
                    $cache->put($markKeys[$index], true, now()->addHours(20));
                }
                $sent++;
                continue;
            }

            Log::warning('Overdue fee notification was not delivered.', [
                'cache_key' => $markKeys[$index] ?? null,
                'error' => $result['error'],
            ]);
        }

        if ($sent === 0) {
            Log::warning('Overdue fee notifications could not be delivered.', ['count' => count($messages)]);
        }

        return $sent;
    }
}
