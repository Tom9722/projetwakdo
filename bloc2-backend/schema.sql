-- base wakdo_arriere - thomas (bloc 2)
-- a importer : mysql -u root -p < schema.sql
-- les comptes seed sont crees par graine.js (script idempotent)

CREATE DATABASE IF NOT EXISTS wakdo_arriere
    CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE wakdo_arriere;

-- comptes du staff (3 roles)
CREATE TABLE IF NOT EXISTS pilote (
    id        INT AUTO_INCREMENT PRIMARY KEY,
    pseudo    VARCHAR(60) NOT NULL UNIQUE,
    empreinte VARCHAR(255) NOT NULL,
    poste     ENUM('admin','cuisine','comptoir') NOT NULL,
    cree_le   DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- carte (les saveurs)
CREATE TABLE IF NOT EXISTS saveur (
    id        INT AUTO_INCREMENT PRIMARY KEY,
    nom       VARCHAR(120) NOT NULL,
    bloc      VARCHAR(40) NOT NULL,
    cout      DECIMAL(6,2) NOT NULL,
    image     VARCHAR(255),
    sur_carte TINYINT(1) NOT NULL DEFAULT 1,
    INDEX idx_saveur_bloc (bloc)
) ENGINE=InnoDB;

-- commandes (les vagues)
-- cycle : captee -> chauffe -> criee -> quittee
CREATE TABLE IF NOT EXISTS vague (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    appel       INT NOT NULL,
    canal       ENUM('sur_place','emporter') NOT NULL DEFAULT 'sur_place',
    montant     DECIMAL(7,2) NOT NULL,
    etat        ENUM('captee','chauffe','criee','quittee') NOT NULL DEFAULT 'captee',
    debut_le    DATETIME DEFAULT CURRENT_TIMESTAMP,
    rendue_le   DATETIME DEFAULT NULL,
    INDEX idx_vague_etat (etat)
) ENGINE=InnoDB;

-- lignes de detail
CREATE TABLE IF NOT EXISTS vague_ligne (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    vague_id    INT NOT NULL,
    nom         VARCHAR(255) NOT NULL,
    cout        DECIMAL(6,2) NOT NULL,
    quantite    INT NOT NULL DEFAULT 1,
    CONSTRAINT fk_ligne_vague FOREIGN KEY (vague_id) REFERENCES vague(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- echantillon de carte
INSERT INTO saveur (nom, bloc, cout, image) VALUES
    ('Menu Le 280',     'menus',    8.80,  '/burgers/280.png'),
    ('Menu Big Tasty',  'menus',    10.60, '/burgers/BIG_TASTY_1_VIANDE.png'),
    ('Le 280',          'burgers',  6.80,  '/burgers/280.png'),
    ('Moyenne Frite',   'frites',   2.75,  '/frites/MOYENNE_FRITE.png'),
    ('Grande Frite',    'frites',   3.50,  '/frites/GRANDE_FRITE.png'),
    ('Coca Cola',       'boissons', 1.90,  '/boissons/coca-cola.png'),
    ('Eau plate',       'boissons', 1.00,  '/boissons/eau.png'),
    ('Sauce barbecue',  'sauces',   0.70,  '/sauces/classic-barbecue.png'),
    ('Sauce ketchup',   'sauces',   0.50,  '/sauces/ketchup.png');

-- les comptes seed sont crees par graine.js (au moment du run, hashes en bcrypt)
