IF OBJECT_ID('dbo.Offers', 'U') IS NOT NULL DROP TABLE dbo.Offers;
IF OBJECT_ID('dbo.PastStays', 'U') IS NOT NULL DROP TABLE dbo.PastStays;
IF OBJECT_ID('dbo.GuestPreferences', 'U') IS NOT NULL DROP TABLE dbo.GuestPreferences;
IF OBJECT_ID('dbo.Guests', 'U') IS NOT NULL DROP TABLE dbo.Guests;
IF OBJECT_ID('dbo.Users', 'U') IS NOT NULL DROP TABLE dbo.Users;

CREATE TABLE dbo.Users (
    UserID INT IDENTITY(1,1) PRIMARY KEY,
    Email NVARCHAR(255) NOT NULL UNIQUE,
    PasswordHash CHAR(64) NOT NULL,
    Role NVARCHAR(50) NOT NULL
);

CREATE TABLE dbo.Guests (
    GuestID INT IDENTITY(1,1) PRIMARY KEY,
    FullName NVARCHAR(255) NOT NULL,
    Email NVARCHAR(255) NOT NULL,
    Phone NVARCHAR(50) NULL,
    LoyaltyTier NVARCHAR(20) NOT NULL CONSTRAINT DF_Guests_LoyaltyTier DEFAULT ('Bronze'),
    DateJoined DATETIME2 NOT NULL CONSTRAINT DF_Guests_DateJoined DEFAULT (SYSDATETIME())
);

CREATE TABLE dbo.GuestPreferences (
    PreferenceID INT IDENTITY(1,1) PRIMARY KEY,
    GuestID INT NOT NULL UNIQUE,
    RoomType NVARCHAR(100) NULL,
    BedType NVARCHAR(100) NULL,
    LikesSpa BIT NOT NULL CONSTRAINT DF_GuestPreferences_LikesSpa DEFAULT (0),
    LikesDining BIT NOT NULL CONSTRAINT DF_GuestPreferences_LikesDining DEFAULT (0),
    Notes NVARCHAR(MAX) NULL,
    CONSTRAINT FK_GuestPreferences_Guests
        FOREIGN KEY (GuestID) REFERENCES dbo.Guests(GuestID)
);

CREATE TABLE dbo.PastStays (
    StayID INT IDENTITY(1,1) PRIMARY KEY,
    GuestID INT NOT NULL,
    RoomType NVARCHAR(100) NOT NULL,
    CheckIn DATE NOT NULL,
    CheckOut DATE NOT NULL,
    TotalSpent DECIMAL(12,2) NOT NULL,
    CONSTRAINT FK_PastStays_Guests
        FOREIGN KEY (GuestID) REFERENCES dbo.Guests(GuestID)
);

CREATE TABLE dbo.Offers (
    OfferID INT IDENTITY(1,1) PRIMARY KEY,
    GuestID INT NOT NULL,
    OfferText NVARCHAR(MAX) NOT NULL,
    CreatedAt DATETIME2 NOT NULL,
    ValidUntil DATE NULL,
    CONSTRAINT FK_Offers_Guests
        FOREIGN KEY (GuestID) REFERENCES dbo.Guests(GuestID)
);
