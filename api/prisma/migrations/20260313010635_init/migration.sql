-- CreateTable
CREATE TABLE `users` (
    `id` VARCHAR(191) NOT NULL,
    `username` VARCHAR(191) NOT NULL,
    `avatar` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `password` VARCHAR(191) NOT NULL,
    `firstName` VARCHAR(191) NOT NULL,
    `lastName` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(191) NULL,
    `role` ENUM('USER', 'ADMIN') NOT NULL DEFAULT 'USER',
    `games_played` INTEGER NOT NULL DEFAULT 0,
    `games_won` INTEGER NOT NULL DEFAULT 0,
    `joined_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `users_username_key`(`username`),
    UNIQUE INDEX `users_email_key`(`email`),
    INDEX `users_username_idx`(`username`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `game_rooms` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `host_id` VARCHAR(191) NOT NULL,
    `max_players` INTEGER NOT NULL DEFAULT 8,
    `game_state` ENUM('waiting', 'card-selection', 'ready-check', 'playing', 'paused', 'finished') NOT NULL DEFAULT 'waiting',
    `call_interval` INTEGER NOT NULL DEFAULT 5,
    `winningPatterns` TEXT NOT NULL,
    `allow_multiple_winners` BOOLEAN NOT NULL DEFAULT false,
    `auto_mark_numbers` BOOLEAN NOT NULL DEFAULT true,
    `sound_enabled` BOOLEAN NOT NULL DEFAULT true,
    `last_call_number` INTEGER NULL,
    `last_call_text` VARCHAR(191) NULL,
    `game_started_at` DATETIME(3) NULL,
    `game_ended_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `game_rooms_host_id_idx`(`host_id`),
    INDEX `game_rooms_game_state_idx`(`game_state`),
    INDEX `game_rooms_created_at_idx`(`created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `players` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `room_id` VARCHAR(191) NOT NULL,
    `selected_card_id` VARCHAR(191) NOT NULL DEFAULT '',
    `board` TEXT NULL,
    `bingo` BOOLEAN NOT NULL DEFAULT false,
    `bingo_pattern` ENUM('line', 'full-house', 'four-corners', 'x-pattern', 't-pattern', 'l-pattern', 'plus-pattern', 'diamond-pattern', 'outer-edge', 'inner-square') NULL,
    `winningCells` TEXT NULL,
    `is_ready` BOOLEAN NOT NULL DEFAULT false,
    `joined_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `last_active_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `players_room_id_idx`(`room_id`),
    INDEX `players_user_id_idx`(`user_id`),
    UNIQUE INDEX `players_user_id_room_id_key`(`user_id`, `room_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `drawn_numbers` (
    `id` VARCHAR(191) NOT NULL,
    `room_id` VARCHAR(191) NOT NULL,
    `number` INTEGER NOT NULL,
    `call` VARCHAR(191) NOT NULL,
    `sequence` INTEGER NOT NULL,
    `drawn_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `drawn_numbers_room_id_sequence_idx`(`room_id`, `sequence`),
    UNIQUE INDEX `drawn_numbers_room_id_number_key`(`room_id`, `number`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `chat_messages` (
    `id` VARCHAR(191) NOT NULL,
    `room_id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `message` TEXT NOT NULL,
    `type` ENUM('user', 'system', 'game') NOT NULL DEFAULT 'user',
    `timestamp` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `chat_messages_room_id_timestamp_idx`(`room_id`, `timestamp`),
    INDEX `chat_messages_user_id_idx`(`user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `game_history` (
    `id` VARCHAR(191) NOT NULL,
    `room_id` VARCHAR(191) NOT NULL,
    `room_name` VARCHAR(191) NOT NULL,
    `winner_id` VARCHAR(191) NOT NULL,
    `winner_username` VARCHAR(191) NOT NULL,
    `pattern` ENUM('line', 'full-house', 'four-corners', 'x-pattern', 't-pattern', 'l-pattern', 'plus-pattern', 'diamond-pattern', 'outer-edge', 'inner-square') NOT NULL,
    `duration` INTEGER NOT NULL,
    `total_players` INTEGER NOT NULL,
    `numbers_called` INTEGER NOT NULL,
    `played_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `game_history_room_id_idx`(`room_id`),
    INDEX `game_history_winner_id_idx`(`winner_id`),
    INDEX `game_history_played_at_idx`(`played_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `game_rooms` ADD CONSTRAINT `game_rooms_host_id_fkey` FOREIGN KEY (`host_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `players` ADD CONSTRAINT `players_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `players` ADD CONSTRAINT `players_room_id_fkey` FOREIGN KEY (`room_id`) REFERENCES `game_rooms`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `drawn_numbers` ADD CONSTRAINT `drawn_numbers_room_id_fkey` FOREIGN KEY (`room_id`) REFERENCES `game_rooms`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `chat_messages` ADD CONSTRAINT `chat_messages_room_id_fkey` FOREIGN KEY (`room_id`) REFERENCES `game_rooms`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `chat_messages` ADD CONSTRAINT `chat_messages_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `game_history` ADD CONSTRAINT `game_history_room_id_fkey` FOREIGN KEY (`room_id`) REFERENCES `game_rooms`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
