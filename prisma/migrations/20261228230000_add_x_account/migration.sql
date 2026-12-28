-- CreateTable
CREATE TABLE `XAccount` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `userId` INTEGER NOT NULL,
    `clientId` VARCHAR(255) NOT NULL,
    `clientSecret` VARCHAR(255) NOT NULL,
    `accessToken` VARCHAR(512) NULL,
    `refreshToken` VARCHAR(512) NULL,
    `expiresAt` DATETIME(3) NULL,
    `isEnabled` TINYINT NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
