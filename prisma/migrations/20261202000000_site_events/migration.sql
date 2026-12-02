-- CreateTable
CREATE TABLE "SiteEvent" (
    "id" BIGSERIAL NOT NULL,
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "type" TEXT NOT NULL,
    "visitor" TEXT NOT NULL,
    "session" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "value" TEXT,
    "source" TEXT,
    "ref" TEXT,
    "device" TEXT,
    "country" TEXT,
    "city" TEXT,
    "lang" TEXT,
    "newVisitor" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "SiteEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SiteEvent_at_idx" ON "SiteEvent"("at");

-- CreateIndex
CREATE INDEX "SiteEvent_type_at_idx" ON "SiteEvent"("type", "at");
