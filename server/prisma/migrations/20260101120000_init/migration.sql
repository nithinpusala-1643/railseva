-- RailSeva initial schema (PostgreSQL)
-- Generated to match prisma/schema.prisma. Apply with `npx prisma migrate deploy`.

CREATE TYPE "Role" AS ENUM ('USER', 'ADMIN');
CREATE TYPE "BookingStatus" AS ENUM ('CONFIRMED', 'RAC', 'WAITLIST', 'CANCELLED', 'COMPLETED');
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'PAID', 'FAILED', 'REFUNDED');
CREATE TYPE "PaymentMethod" AS ENUM ('UPI', 'CARD', 'NETBANKING', 'WALLET');
CREATE TYPE "RefundStatus" AS ENUM ('PENDING', 'PROCESSED', 'FAILED');
CREATE TYPE "QuotaType" AS ENUM ('GENERAL', 'LADIES', 'SENIOR_CITIZEN', 'TATKAL', 'DIVYAANG');

CREATE TABLE "User" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "phone" TEXT,
  "passwordHash" TEXT NOT NULL,
  "role" "Role" NOT NULL DEFAULT 'USER',
  "emailVerified" BOOLEAN NOT NULL DEFAULT false,
  "otpCode" TEXT,
  "otpExpiresAt" TIMESTAMP(3),
  "resetToken" TEXT,
  "resetTokenExpires" TIMESTAMP(3),
  "preferredLanguage" TEXT NOT NULL DEFAULT 'en',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

CREATE TABLE "SavedPassenger" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "age" INTEGER NOT NULL,
  "gender" TEXT NOT NULL,
  "berthPreference" TEXT NOT NULL DEFAULT 'NO_PREFERENCE',
  "nationality" TEXT NOT NULL DEFAULT 'Indian',
  "seniorCitizen" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "SavedPassenger_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "SavedPassenger_userId_idx" ON "SavedPassenger"("userId");

CREATE TABLE "Station" (
  "id" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "city" TEXT NOT NULL,
  "state" TEXT NOT NULL,
  "zone" TEXT,
  "lat" DOUBLE PRECISION,
  "lng" DOUBLE PRECISION,
  "active" BOOLEAN NOT NULL DEFAULT true,
  CONSTRAINT "Station_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Station_code_key" ON "Station"("code");
CREATE INDEX "Station_name_idx" ON "Station"("name");
CREATE INDEX "Station_city_idx" ON "Station"("city");

CREATE TABLE "Train" (
  "id" TEXT NOT NULL,
  "number" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "sourceCode" TEXT NOT NULL,
  "destCode" TEXT NOT NULL,
  "runsOn" INTEGER[],
  "distanceKm" INTEGER NOT NULL,
  "durationMin" INTEGER NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Train_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Train_number_key" ON "Train"("number");
CREATE INDEX "Train_sourceCode_destCode_idx" ON "Train"("sourceCode", "destCode");
CREATE INDEX "Train_name_idx" ON "Train"("name");

CREATE TABLE "TrainStop" (
  "id" TEXT NOT NULL,
  "trainId" TEXT NOT NULL,
  "seq" INTEGER NOT NULL,
  "stationCode" TEXT NOT NULL,
  "arrival" TEXT,
  "departure" TEXT,
  "day" INTEGER NOT NULL DEFAULT 1,
  "distanceKm" INTEGER NOT NULL,
  "haltMin" INTEGER NOT NULL DEFAULT 0,
  "platform" TEXT,
  CONSTRAINT "TrainStop_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "TrainStop_trainId_seq_key" ON "TrainStop"("trainId", "seq");
CREATE INDEX "TrainStop_trainId_idx" ON "TrainStop"("trainId");
CREATE INDEX "TrainStop_stationCode_idx" ON "TrainStop"("stationCode");

CREATE TABLE "TrainClass" (
  "id" TEXT NOT NULL,
  "trainId" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "baseFare" INTEGER NOT NULL,
  "seats" INTEGER NOT NULL,
  CONSTRAINT "TrainClass_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "TrainClass_trainId_code_key" ON "TrainClass"("trainId", "code");
CREATE INDEX "TrainClass_trainId_idx" ON "TrainClass"("trainId");

CREATE TABLE "TrainSchedule" (
  "id" TEXT NOT NULL,
  "trainId" TEXT NOT NULL,
  "journeyDate" DATE NOT NULL,
  "chartPrepared" BOOLEAN NOT NULL DEFAULT false,
  "status" TEXT NOT NULL DEFAULT 'ON_TIME',
  CONSTRAINT "TrainSchedule_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "TrainSchedule_trainId_journeyDate_key" ON "TrainSchedule"("trainId", "journeyDate");

CREATE TABLE "AvailabilitySnapshot" (
  "id" TEXT NOT NULL,
  "trainId" TEXT NOT NULL,
  "journeyDate" DATE NOT NULL,
  "classCode" TEXT NOT NULL,
  "quota" "QuotaType" NOT NULL DEFAULT 'GENERAL',
  "availableSeats" INTEGER NOT NULL,
  "racSeats" INTEGER NOT NULL,
  "waitlistSeats" INTEGER NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'AVAILABLE',
  "source" TEXT NOT NULL DEFAULT 'demo',
  "capturedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AvailabilitySnapshot_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "AvailabilitySnapshot_trainId_journeyDate_classCode_quota_key"
  ON "AvailabilitySnapshot"("trainId", "journeyDate", "classCode", "quota");
CREATE INDEX "AvailabilitySnapshot_trainId_journeyDate_idx" ON "AvailabilitySnapshot"("trainId", "journeyDate");

CREATE TABLE "Booking" (
  "id" TEXT NOT NULL,
  "pnr" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "trainId" TEXT NOT NULL,
  "journeyDate" DATE NOT NULL,
  "fromCode" TEXT NOT NULL,
  "toCode" TEXT NOT NULL,
  "classCode" TEXT NOT NULL,
  "quota" "QuotaType" NOT NULL DEFAULT 'GENERAL',
  "status" "BookingStatus" NOT NULL DEFAULT 'CONFIRMED',
  "coach" TEXT,
  "boardingPoint" TEXT,
  "baseFare" INTEGER NOT NULL,
  "reservationFee" INTEGER NOT NULL DEFAULT 0,
  "superfastFee" INTEGER NOT NULL DEFAULT 0,
  "gst" INTEGER NOT NULL DEFAULT 0,
  "convenienceFee" INTEGER NOT NULL DEFAULT 0,
  "totalFare" INTEGER NOT NULL,
  "contactName" TEXT NOT NULL,
  "contactEmail" TEXT NOT NULL,
  "contactPhone" TEXT NOT NULL,
  "chartPrepared" BOOLEAN NOT NULL DEFAULT false,
  "refundAmount" INTEGER NOT NULL DEFAULT 0,
  "cancelledAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Booking_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Booking_pnr_key" ON "Booking"("pnr");
CREATE INDEX "Booking_userId_idx" ON "Booking"("userId");
CREATE INDEX "Booking_journeyDate_idx" ON "Booking"("journeyDate");

CREATE TABLE "BookingPassenger" (
  "id" TEXT NOT NULL,
  "bookingId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "age" INTEGER NOT NULL,
  "gender" TEXT NOT NULL,
  "berthPreference" TEXT NOT NULL DEFAULT 'NO_PREFERENCE',
  "nationality" TEXT NOT NULL DEFAULT 'Indian',
  "seniorCitizen" BOOLEAN NOT NULL DEFAULT false,
  "status" TEXT NOT NULL DEFAULT 'CONFIRMED',
  "coach" TEXT,
  "berth" TEXT,
  "berthType" TEXT,
  CONSTRAINT "BookingPassenger_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "BookingPassenger_bookingId_idx" ON "BookingPassenger"("bookingId");

CREATE TABLE "Payment" (
  "id" TEXT NOT NULL,
  "bookingId" TEXT NOT NULL,
  "orderId" TEXT NOT NULL,
  "provider" TEXT NOT NULL DEFAULT 'simulated',
  "method" "PaymentMethod" NOT NULL DEFAULT 'UPI',
  "amount" INTEGER NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'INR',
  "status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
  "providerPaymentId" TEXT,
  "signatureVerified" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Payment_orderId_key" ON "Payment"("orderId");
CREATE INDEX "Payment_bookingId_idx" ON "Payment"("bookingId");

CREATE TABLE "Refund" (
  "id" TEXT NOT NULL,
  "bookingId" TEXT NOT NULL,
  "paymentId" TEXT,
  "amount" INTEGER NOT NULL,
  "status" "RefundStatus" NOT NULL DEFAULT 'PENDING',
  "reason" TEXT NOT NULL,
  "processedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Refund_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "Refund_bookingId_idx" ON "Refund"("bookingId");

CREATE TABLE "Notification" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "type" TEXT NOT NULL DEFAULT 'INFO',
  "read" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "Notification_userId_read_idx" ON "Notification"("userId", "read");

CREATE TABLE "AdminUser" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "permissions" TEXT[],
  "lastLoginAt" TIMESTAMP(3),
  CONSTRAINT "AdminUser_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "AdminUser_userId_key" ON "AdminUser"("userId");

CREATE TABLE "AuditLog" (
  "id" TEXT NOT NULL,
  "actorId" TEXT,
  "actorRole" TEXT NOT NULL DEFAULT 'GUEST',
  "action" TEXT NOT NULL,
  "entity" TEXT NOT NULL,
  "entityId" TEXT,
  "meta" JSONB,
  "ip" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");
CREATE INDEX "AuditLog_action_idx" ON "AuditLog"("action");

CREATE TABLE "ContactMessage" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "subject" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'OPEN',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ContactMessage_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "SavedPassenger" ADD CONSTRAINT "SavedPassenger_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TrainStop" ADD CONSTRAINT "TrainStop_trainId_fkey"
  FOREIGN KEY ("trainId") REFERENCES "Train"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TrainClass" ADD CONSTRAINT "TrainClass_trainId_fkey"
  FOREIGN KEY ("trainId") REFERENCES "Train"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TrainSchedule" ADD CONSTRAINT "TrainSchedule_trainId_fkey"
  FOREIGN KEY ("trainId") REFERENCES "Train"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AvailabilitySnapshot" ADD CONSTRAINT "AvailabilitySnapshot_trainId_fkey"
  FOREIGN KEY ("trainId") REFERENCES "Train"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_trainId_fkey"
  FOREIGN KEY ("trainId") REFERENCES "Train"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "BookingPassenger" ADD CONSTRAINT "BookingPassenger_bookingId_fkey"
  FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_bookingId_fkey"
  FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Refund" ADD CONSTRAINT "Refund_bookingId_fkey"
  FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Refund" ADD CONSTRAINT "Refund_paymentId_fkey"
  FOREIGN KEY ("paymentId") REFERENCES "Payment"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AdminUser" ADD CONSTRAINT "AdminUser_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_actorId_fkey"
  FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
