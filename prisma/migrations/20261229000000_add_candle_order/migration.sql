-- CreateTable
CREATE TABLE `CryptocurrencyCandleOrder` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `userId` INTEGER NOT NULL,
    `symbol` VARCHAR(20) NOT NULL,
    `candleInterval` VARCHAR(10) NOT NULL,
    `budget` INTEGER NOT NULL,
    `isEnabled` TINYINT NOT NULL DEFAULT 0,
    `positionSize` DECIMAL(24, 8) NOT NULL DEFAULT 0,
    `positionCost` DECIMAL(24, 8) NOT NULL DEFAULT 0,
    `pendingOrderId` VARCHAR(36) NULL,
    `pendingAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `CryptocurrencyCandleOrder_userId_key`(`userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
