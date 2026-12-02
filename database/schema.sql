CREATE TABLE IF NOT EXISTS profiles (
  id VARCHAR(32) NOT NULL,
  email VARCHAR(255) NOT NULL,
  passwordHash VARCHAR(255) NOT NULL,
  displayName VARCHAR(255) NULL,
  avatarUrl VARCHAR(2048) NULL,
  bio TEXT NULL,
  location VARCHAR(255) NULL,
  role ENUM('ORGANIZER', 'ADMIN', 'VOLUNTEER') NOT NULL DEFAULT 'VOLUNTEER',
  createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updatedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY profiles_email_key (email)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS organizations (
  id VARCHAR(32) NOT NULL,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL,
  description TEXT NULL,
  website VARCHAR(2048) NULL,
  logoUrl VARCHAR(2048) NULL,
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  location VARCHAR(255) NULL,
  ownerId VARCHAR(32) NOT NULL,
  createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updatedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY organizations_slug_key (slug),
  UNIQUE KEY organizations_ownerId_key (ownerId),
  CONSTRAINT organizations_ownerId_fkey
    FOREIGN KEY (ownerId) REFERENCES profiles (id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS drives (
  id VARCHAR(32) NOT NULL,
  createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updatedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  startsAt DATETIME(3) NULL,
  endsAt DATETIME(3) NULL,
  title VARCHAR(120) NOT NULL,
  description TEXT NOT NULL,
  summary VARCHAR(500) NULL,
  mediaUrl VARCHAR(2048) NULL,
  imageUrl VARCHAR(2048) NULL,
  category ENUM('HEALTHCARE', 'DISASTERS', 'FOOD', 'CLOTHING', 'EDUCATION', 'TOYS', 'FURNITURE', 'HYGIENE', 'MONETARY', 'MISCELLANEOUS') NOT NULL DEFAULT 'MONETARY',
  status ENUM('DRAFT', 'ACTIVE', 'FUNDED', 'EXPIRED', 'REJECTED', 'ARCHIVED') NOT NULL DEFAULT 'DRAFT',
  location VARCHAR(255) NULL,
  locationLat DOUBLE NULL,
  locationLng DOUBLE NULL,
  creatorId VARCHAR(32) NOT NULL,
  orgId VARCHAR(32) NULL,
  trueVotesCount INT NOT NULL DEFAULT 0,
  falseVotesCount INT NOT NULL DEFAULT 0,
  adminReviewed BOOLEAN NOT NULL DEFAULT FALSE,
  progress DOUBLE NOT NULL DEFAULT 0,
  donorsCount INT NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY drives_category_idx (category),
  KEY drives_status_idx (status),
  KEY drives_location_idx (locationLat, locationLng),
  KEY drives_orgId_idx (orgId),
  KEY drives_creatorId_idx (creatorId),
  CONSTRAINT drives_creatorId_fkey
    FOREIGN KEY (creatorId) REFERENCES profiles (id),
  CONSTRAINT drives_orgId_fkey
    FOREIGN KEY (orgId) REFERENCES organizations (id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS drive_items (
  id VARCHAR(32) NOT NULL,
  createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  driveId VARCHAR(32) NOT NULL,
  name VARCHAR(255) NOT NULL,
  description TEXT NULL,
  quantity INT NOT NULL DEFAULT 1,
  unit VARCHAR(100) NULL,
  urgency VARCHAR(100) NULL,
  PRIMARY KEY (id),
  KEY drive_items_driveId_idx (driveId),
  CONSTRAINT drive_items_driveId_fkey
    FOREIGN KEY (driveId) REFERENCES drives (id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS updates (
  id VARCHAR(32) NOT NULL,
  createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updatedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  driveId VARCHAR(32) NOT NULL,
  authorId VARCHAR(32) NOT NULL,
  title VARCHAR(120) NOT NULL,
  body TEXT NOT NULL,
  PRIMARY KEY (id),
  KEY updates_driveId_idx (driveId),
  KEY updates_authorId_idx (authorId),
  CONSTRAINT updates_driveId_fkey
    FOREIGN KEY (driveId) REFERENCES drives (id) ON DELETE CASCADE,
  CONSTRAINT updates_authorId_fkey
    FOREIGN KEY (authorId) REFERENCES profiles (id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS saved_drives (
  id VARCHAR(32) NOT NULL,
  createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  userId VARCHAR(32) NOT NULL,
  driveId VARCHAR(32) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY saved_drives_userId_driveId_key (userId, driveId),
  KEY saved_drives_userId_idx (userId),
  KEY saved_drives_driveId_idx (driveId),
  CONSTRAINT saved_drives_userId_fkey
    FOREIGN KEY (userId) REFERENCES profiles (id) ON DELETE CASCADE,
  CONSTRAINT saved_drives_driveId_fkey
    FOREIGN KEY (driveId) REFERENCES drives (id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS follows (
  id VARCHAR(32) NOT NULL,
  createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  followerId VARCHAR(32) NOT NULL,
  orgId VARCHAR(32) NULL,
  driveId VARCHAR(32) NULL,
  PRIMARY KEY (id),
  UNIQUE KEY follows_followerId_orgId_key (followerId, orgId),
  UNIQUE KEY follows_followerId_driveId_key (followerId, driveId),
  KEY follows_followerId_idx (followerId),
  KEY follows_orgId_idx (orgId),
  KEY follows_driveId_idx (driveId),
  CONSTRAINT follows_followerId_fkey
    FOREIGN KEY (followerId) REFERENCES profiles (id) ON DELETE CASCADE,
  CONSTRAINT follows_orgId_fkey
    FOREIGN KEY (orgId) REFERENCES organizations (id) ON DELETE CASCADE,
  CONSTRAINT follows_driveId_fkey
    FOREIGN KEY (driveId) REFERENCES drives (id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS drive_votes (
  id VARCHAR(32) NOT NULL,
  createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updatedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  type ENUM('TRUE_INFO', 'FALSE_INFO') NOT NULL,
  userId VARCHAR(32) NOT NULL,
  driveId VARCHAR(32) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY drive_votes_userId_driveId_key (userId, driveId),
  KEY drive_votes_driveId_idx (driveId),
  KEY drive_votes_userId_idx (userId),
  CONSTRAINT drive_votes_userId_fkey
    FOREIGN KEY (userId) REFERENCES profiles (id) ON DELETE CASCADE,
  CONSTRAINT drive_votes_driveId_fkey
    FOREIGN KEY (driveId) REFERENCES drives (id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS sessions (
  tokenHash CHAR(64) NOT NULL,
  userId VARCHAR(32) NOT NULL,
  expiresAt DATETIME(3) NOT NULL,
  PRIMARY KEY (tokenHash),
  KEY sessions_userId_idx (userId),
  KEY sessions_expiresAt_idx (expiresAt),
  CONSTRAINT sessions_userId_fkey
    FOREIGN KEY (userId) REFERENCES profiles (id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS password_resets (
  tokenHash CHAR(64) NOT NULL,
  userId VARCHAR(32) NOT NULL,
  expiresAt DATETIME(3) NOT NULL,
  PRIMARY KEY (tokenHash),
  KEY password_resets_userId_idx (userId),
  KEY password_resets_expiresAt_idx (expiresAt),
  CONSTRAINT password_resets_userId_fkey
    FOREIGN KEY (userId) REFERENCES profiles (id) ON DELETE CASCADE
) ENGINE=InnoDB;
