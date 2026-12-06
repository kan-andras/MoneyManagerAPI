-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Gép: 127.0.0.1
-- Létrehozás ideje: 2026. Dec 06. 12:49
-- Kiszolgáló verziója: 10.4.32-MariaDB
-- PHP verzió: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Adatbázis: `moneymanager`
--
CREATE DATABASE IF NOT EXISTS `moneymanager` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_hungarian_ci;
USE `moneymanager`;

-- --------------------------------------------------------

--
-- Tábla szerkezet ehhez a táblához `categories`
--

CREATE TABLE `categories` (
  `ID` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `name` varchar(100) NOT NULL,
  `type` enum('income','expense') NOT NULL,
  `color` varchar(100) DEFAULT NULL,
  `icon` varchar(100) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_hungarian_ci;

--
-- A tábla adatainak kiíratása `categories`
--

INSERT INTO `categories` (`ID`, `user_id`, `name`, `type`, `color`, `icon`) VALUES
(4, 1, 'Example', 'expense', '#FF0000', 'example-icon');

-- --------------------------------------------------------

--
-- Tábla szerkezet ehhez a táblához `recurring_transactions`
--

CREATE TABLE `recurring_transactions` (
  `ID` int(11) NOT NULL,
  `wallet_id` int(11) NOT NULL,
  `category_id` int(11) NOT NULL,
  `type` enum('income','expense') NOT NULL,
  `amount` decimal(20,2) NOT NULL,
  `note` text DEFAULT NULL,
  `frequency` enum('daily','weekly','monthly','yearly') NOT NULL,
  `start_date` date NOT NULL,
  `end_date` date DEFAULT NULL,
  `next_date` date NOT NULL,
  `active` tinyint(1) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_hungarian_ci;

--
-- A tábla adatainak kiíratása `recurring_transactions`
--

INSERT INTO `recurring_transactions` (`ID`, `wallet_id`, `category_id`, `type`, `amount`, `note`, `frequency`, `start_date`, `end_date`, `next_date`, `active`) VALUES
(2, 1, 4, 'expense', 5000.00, 'Kifizetés a dolgozóknak.', 'daily', '2026-12-10', '2026-12-17', '2026-12-24', 0);

-- --------------------------------------------------------

--
-- Tábla szerkezet ehhez a táblához `transactions`
--

CREATE TABLE `transactions` (
  `ID` int(11) NOT NULL,
  `wallet_id` int(11) NOT NULL,
  `category_id` int(11) NOT NULL,
  `type` enum('income','expense') NOT NULL,
  `amount` decimal(20,2) NOT NULL,
  `note` text DEFAULT NULL,
  `transaction_date` date NOT NULL,
  `created_at` date NOT NULL DEFAULT current_timestamp(),
  `recurring_transaction_id` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_hungarian_ci;

--
-- A tábla adatainak kiíratása `transactions`
--

INSERT INTO `transactions` (`ID`, `wallet_id`, `category_id`, `type`, `amount`, `note`, `transaction_date`, `created_at`, `recurring_transaction_id`) VALUES
(1, 1, 4, 'income', 6000.00, 'Example', '2026-12-25', '2026-12-06', 2),
(2, 1, 4, 'income', 25000.00, 'Teszt bevétel', '2026-12-03', '2026-12-06', NULL),
(3, 1, 4, 'expense', 5000.00, 'Teszt kiadás', '2026-12-03', '2026-12-06', NULL);

-- --------------------------------------------------------

--
-- Tábla szerkezet ehhez a táblához `transfers`
--

CREATE TABLE `transfers` (
  `ID` int(11) NOT NULL,
  `source_id` int(11) NOT NULL,
  `target_id` int(11) NOT NULL,
  `sent_amount` decimal(20,2) NOT NULL,
  `received_amount` decimal(20,2) NOT NULL,
  `transfer_date` date NOT NULL,
  `note` text DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_hungarian_ci;

--
-- A tábla adatainak kiíratása `transfers`
--

INSERT INTO `transfers` (`ID`, `source_id`, `target_id`, `sent_amount`, `received_amount`, `transfer_date`, `note`) VALUES
(4, 1, 1, 10000.00, 10000.00, '2026-12-03', 'Teszt átutalás');

-- --------------------------------------------------------

--
-- Tábla szerkezet ehhez a táblához `users`
--

CREATE TABLE `users` (
  `ID` int(11) NOT NULL,
  `name` varchar(100) NOT NULL,
  `email` varchar(100) NOT NULL,
  `password` varchar(200) NOT NULL,
  `role` varchar(50) NOT NULL,
  `registered_at` date NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_hungarian_ci;

--
-- A tábla adatainak kiíratása `users`
--

INSERT INTO `users` (`ID`, `name`, `email`, `password`, `role`, `registered_at`) VALUES
(1, 'Example Modositott', 'example@example.test', '363fcaaabab00aa655e1641980672369f824ca2a', 'user', '2026-11-30'),
(2, 'admin', 'admin@example.test', '79a12a55b5d56faaef1a5a9ebccdf82fb637ae30', 'admin', '2026-12-01');

-- --------------------------------------------------------

--
-- Tábla szerkezet ehhez a táblához `wallets`
--

CREATE TABLE `wallets` (
  `ID` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `wallet_name` varchar(100) NOT NULL,
  `description` text DEFAULT NULL,
  `currency` varchar(100) NOT NULL,
  `opening_balance` decimal(20,2) NOT NULL,
  `created_at` date NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_hungarian_ci;

--
-- A tábla adatainak kiíratása `wallets`
--

INSERT INTO `wallets` (`ID`, `user_id`, `wallet_name`, `description`, `currency`, `opening_balance`, `created_at`) VALUES
(1, 1, 'Ceg', 'Vállalkozási pénztárca', 'Forint', 1020000.00, '2026-12-06'),
(2, 1, '', NULL, '', 120000.00, '2026-12-06');

--
-- Indexek a kiírt táblákhoz
--

--
-- A tábla indexei `categories`
--
ALTER TABLE `categories`
  ADD PRIMARY KEY (`ID`),
  ADD KEY `fk_categories_users` (`user_id`);

--
-- A tábla indexei `recurring_transactions`
--
ALTER TABLE `recurring_transactions`
  ADD PRIMARY KEY (`ID`),
  ADD KEY `fk_recurring_wallet` (`wallet_id`),
  ADD KEY `fk_recurring_category` (`category_id`);

--
-- A tábla indexei `transactions`
--
ALTER TABLE `transactions`
  ADD PRIMARY KEY (`ID`),
  ADD KEY `fk_transactions_wallet` (`wallet_id`),
  ADD KEY `fk_transactions_category` (`category_id`),
  ADD KEY `fk_transactions_recurring` (`recurring_transaction_id`);

--
-- A tábla indexei `transfers`
--
ALTER TABLE `transfers`
  ADD PRIMARY KEY (`ID`),
  ADD KEY `fk_transfer_source` (`source_id`),
  ADD KEY `fk_transfer_target` (`target_id`);

--
-- A tábla indexei `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`ID`),
  ADD UNIQUE KEY `email` (`email`);

--
-- A tábla indexei `wallets`
--
ALTER TABLE `wallets`
  ADD PRIMARY KEY (`ID`),
  ADD KEY `fk_wallets_users` (`user_id`);

--
-- A kiírt táblák AUTO_INCREMENT értéke
--

--
-- AUTO_INCREMENT a táblához `categories`
--
ALTER TABLE `categories`
  MODIFY `ID` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT a táblához `recurring_transactions`
--
ALTER TABLE `recurring_transactions`
  MODIFY `ID` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT a táblához `transactions`
--
ALTER TABLE `transactions`
  MODIFY `ID` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT a táblához `transfers`
--
ALTER TABLE `transfers`
  MODIFY `ID` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT a táblához `users`
--
ALTER TABLE `users`
  MODIFY `ID` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT a táblához `wallets`
--
ALTER TABLE `wallets`
  MODIFY `ID` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- Megkötések a kiírt táblákhoz
--

--
-- Megkötések a táblához `categories`
--
ALTER TABLE `categories`
  ADD CONSTRAINT `fk_categories_users` FOREIGN KEY (`user_id`) REFERENCES `users` (`ID`);

--
-- Megkötések a táblához `recurring_transactions`
--
ALTER TABLE `recurring_transactions`
  ADD CONSTRAINT `fk_recurring_category` FOREIGN KEY (`category_id`) REFERENCES `categories` (`ID`),
  ADD CONSTRAINT `fk_recurring_wallet` FOREIGN KEY (`wallet_id`) REFERENCES `wallets` (`ID`);

--
-- Megkötések a táblához `transactions`
--
ALTER TABLE `transactions`
  ADD CONSTRAINT `fk_transactions_category` FOREIGN KEY (`category_id`) REFERENCES `categories` (`ID`),
  ADD CONSTRAINT `fk_transactions_recurring` FOREIGN KEY (`recurring_transaction_id`) REFERENCES `recurring_transactions` (`ID`),
  ADD CONSTRAINT `fk_transactions_wallet` FOREIGN KEY (`wallet_id`) REFERENCES `wallets` (`ID`);

--
-- Megkötések a táblához `transfers`
--
ALTER TABLE `transfers`
  ADD CONSTRAINT `fk_transfer_source` FOREIGN KEY (`source_id`) REFERENCES `wallets` (`ID`),
  ADD CONSTRAINT `fk_transfer_target` FOREIGN KEY (`target_id`) REFERENCES `wallets` (`ID`);

--
-- Megkötések a táblához `wallets`
--
ALTER TABLE `wallets`
  ADD CONSTRAINT `fk_wallets_users` FOREIGN KEY (`user_id`) REFERENCES `users` (`ID`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
