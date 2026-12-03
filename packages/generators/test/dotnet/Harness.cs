// Behaviour harness for the Unity target, compiled together with the output generated from
// examples/arcanus-legends.json (default namespace) and RUN by src/unity/dotnet.test.ts.
//
// Golden files prove the emitted rules did not change; this proves they are right: progression,
// recipe checks, crafted stats and independent loot rolls, against the real Arcanus content.
// Prints "OK <n> checks" and exits 0, or names the first failure and exits 1.

using System;
using System.Collections.Generic;
using OpenItem.Generated;

internal static class Harness
{
    private static int checks;

    private static void Check(bool condition, string what)
    {
        checks++;
        if (condition) return;
        Console.WriteLine("FAIL " + what);
        Environment.Exit(1);
    }

    private static void Equal<T>(T expected, T actual, string what) =>
        Check(EqualityComparer<T>.Default.Equals(expected, actual), what + ": expected " + expected + ", got " + actual);

    private static int Main()
    {
        CheckCatalog();
        CheckProgression();
        CheckRecipes();
        CheckLoot();
        Console.WriteLine("OK " + checks + " checks");
        return 0;
    }

    private static void CheckCatalog()
    {
        Equal("0.1-draft", ItemCatalog.SpecVersion, "spec version");
        Equal(ItemIds.FireI, "fire-i", "id constant");
        Check(ReferenceEquals(Items.FireI, ItemCatalog.FindItem("fire-i")), "FindItem returns the same instance");
        Check(ItemCatalog.FindItem("item:fire-i") == null, "Find takes bare ids");
        Check(ItemCatalog.FindItem(null) == null, "Find(null) is null");
        Check(ItemCatalog.FindItem("constructor") == null, "no prototype-style lookups");

        for (var i = 1; i < ItemCatalog.AllItems.Count; i++)
        {
            Check(string.CompareOrdinal(ItemCatalog.AllItems[i - 1].Id, ItemCatalog.AllItems[i].Id) < 0, "items sorted by id");
        }

        var fire = Items.FireI;
        Equal("material", fire.Category, "category");
        Equal("core", fire.MaterialSlot, "material slot");
        Equal(99, fire.Stack, "stack");
        Check(fire.IsStackable && fire.IsMaterial && !fire.HasProgression, "fire-i flags");
        Equal(1, Items.FlameWand.Stack, "absent stack means 1");
        Check(!Items.FlameWand.IsStackable, "wands do not stack");
        Equal(CurrencyIds.MagicCrystal, fire.Price.Currency, "price currency");
        Check(fire.Price.HasSell && !fire.Price.HasBuy && fire.Price.Sell == 3, "price sell only");
        Check(Items.Spellbook.Price == null, "untraded item has no price");
        Equal(1, Items.HealthPotion.Extensions.Count, "x- carried");
        Equal("{\"health\":40}", Items.HealthPotion.Extensions[0].Json, "x- canonical json");

        var station = Recipes.FlameWand.Station;
        Check(station.IsPresent && station.IsVendor, "vendor station");
        Equal("x-arcanus-station", station.Kind, "station kind");
        Equal("mayors-workbench", station.Id, "station id");
    }

    private static void CheckProgression()
    {
        var wand = Items.FlameWand;
        Equal(3, wand.MaxLevel, "T1 wand max level");
        Equal(3, ItemProgression.MaxLevel(wand), "MaxLevel");
        Equal(1, ItemProgression.MaxLevel(Items.FireI), "no progression -> 1");

        Equal(1, ItemProgression.LevelForXp(wand, 0), "0 xp");
        Equal(1, ItemProgression.LevelForXp(wand, 79), "79 xp");
        Equal(2, ItemProgression.LevelForXp(wand, 80), "80 xp");
        Equal(2, ItemProgression.LevelForXp(wand, 239), "239 xp");
        Equal(3, ItemProgression.LevelForXp(wand, 240), "240 xp: both thresholds in one award");
        Equal(3, ItemProgression.LevelForXp(wand, 100000), "xp beyond the table");
        Equal(4, ItemProgression.LevelForXp(Items.FrostWand, 680), "T2: 120 + 220 + 340");
        Equal(3, ItemProgression.LevelForXp(Items.FrostWand, 679), "T2 one short");

        Equal(0L, ItemProgression.TotalXpForLevel(wand, 1), "total for level 1");
        Equal(240L, ItemProgression.TotalXpForLevel(wand, 3), "total for level 3");
        Equal(240L, ItemProgression.TotalXpForLevel(wand, 9), "total clamps");
        Equal(30L, ItemProgression.XpToNextLevel(wand, 50), "to next from 50");
        Equal(0L, ItemProgression.XpToNextLevel(wand, 240), "mastered needs nothing");

        Check(!ItemProgression.IsMastered(wand, 2), "level 2 not mastered");
        Check(ItemProgression.IsMastered(wand, 3), "max level mastered");
        Check(!ItemProgression.IsMastered(Items.FireI, 1), "no progression is never mastered");

        Equal(8d, ItemProgression.StatAt(wand, 1, "magic-damage"), "base stat");
        Equal(0d, ItemProgression.StatAt(wand, 1, "fire-damage"), "no grant at 1");
        Equal(4d, ItemProgression.StatAt(wand, 3, "fire-damage"), "two grants");
        Equal(8d, ItemProgression.StatAt(wand, 3, "mana"), "mana grants");
        Equal(4d, ItemProgression.StatAt(wand, 99, "fire-damage"), "level clamps");

        var stats = ItemProgression.StatsAt(wand, 2);
        Equal(3, stats.Length, "stats at 2");
        Equal("fire-damage", stats[0].Name, "sorted 0");
        Equal("magic-damage", stats[1].Name, "sorted 1");
        Equal("mana", stats[2].Name, "sorted 2");

        Check(!ItemProgression.HasUnlock(wand, 2, "augment-slot"), "augment closed at 2");
        Check(ItemProgression.HasUnlock(wand, 3, "augment-slot"), "augment open at 3");
    }

    private static void CheckRecipes()
    {
        var flame = Recipes.FlameWand;
        var ok = new[] { new SlotOffer("base", ItemIds.BasicWood, 5, 1), new SlotOffer("core", ItemIds.FireI, 2, 1) };
        Check(RecipeRules.Check(flame, ok).IsOk, "flame wand with base + 2 fire cores");

        Equal(RecipeCheckStatus.NotEnough, RecipeRules.Check(flame, new[] { ok[0], new SlotOffer("core", ItemIds.FireI, 1, 1) }).Status, "one core is not enough");
        Equal(RecipeCheckStatus.MissingIngredient, RecipeRules.Check(flame, new[] { ok[1] }).Status, "base missing");
        Equal("base", RecipeRules.Check(flame, new[] { ok[1] }).IngredientId, "names the missing slot");
        Equal(RecipeCheckStatus.ItemNotAccepted, RecipeRules.Check(flame, new[] { new SlotOffer("base", ItemIds.Rimewood, 1, 1), ok[1] }).Status, "tier 2 base refused by maxTier 1");
        Equal(RecipeCheckStatus.ItemNotAccepted, RecipeRules.Check(flame, new[] { ok[0], new SlotOffer("core", ItemIds.NatureI, 2, 1) }).Status, "wrong core");
        Equal(RecipeCheckStatus.UnknownIngredient, RecipeRules.Check(flame, new[] { ok[0], ok[1], new SlotOffer("relic", ItemIds.FireI, 1, 1) }).Status, "unknown slot");
        Equal(RecipeCheckStatus.DuplicateIngredient, RecipeRules.Check(flame, new[] { ok[0], ok[0], ok[1] }).Status, "slot twice");
        Equal(RecipeCheckStatus.UnknownItem, RecipeRules.Check(flame, new[] { new SlotOffer("base", "bark", 1, 1), ok[1] }).Status, "unknown item");
        Check(RecipeRules.Check(flame, new[] { ok[0], ok[1], new SlotOffer("augment", ItemIds.InkRibbon, 1, 1) }).IsOk, "optional augment accepted");

        // Mastery: the temper recipe needs a Flame Wand at its maximum level.
        var temper = Recipes.TemperFlameWand;
        var cores = new SlotOffer("core", ItemIds.FireI, 3, 1);
        Equal(RecipeCheckStatus.NotMastered, RecipeRules.Check(temper, new[] { new SlotOffer("wand", ItemIds.FlameWand, 1, 2), cores }).Status, "level 2 is not mastered");
        Check(RecipeRules.Check(temper, new[] { new SlotOffer("wand", ItemIds.FlameWand, 1, 3), cores }).IsOk, "mastered flame wand tempers");
        Check(RecipeRules.Accepts(temper.Ingredient("wand"), Items.FlameWand), "Accepts ignores mastery");
        Check(!RecipeRules.Accepts(temper.Ingredient("wand"), Items.FlameWand, 1), "Accepts with level checks mastery");

        // Filters: the frost wand's optional wand slot takes any mastered tier 1 wand.
        var frostWandSlot = Recipes.FrostWand.Ingredient("wand");
        Check(RecipeRules.Accepts(frostWandSlot, Items.GroveWand, 3), "mastered grove wand");
        Check(!RecipeRules.Accepts(frostWandSlot, Items.FrostWand, 4), "tier 2 wand refused");
        Check(!RecipeRules.Accepts(frostWandSlot, Items.FireI, 1), "material refused by category");
        Check(RecipeRules.Accepts(Recipes.FrostWand.Ingredient("core"), Items.FrostIi), "ice core tier 2");
        Check(!RecipeRules.Accepts(Recipes.FrostWand.Ingredient("core"), Items.FireI), "fire core refused by element");

        Check(RecipeRules.CanAfford(flame, id => id == CurrencyIds.MagicCrystal ? 25 : 0), "25 crystals afford");
        Check(!RecipeRules.CanAfford(flame, id => 24), "24 do not");

        // Crafted stats: flame wand 8 magic + basic wood 2 magic + 2 x fire-i 5 fire.
        var crafted = RecipeRules.CraftedStats(flame, ok);
        Equal(2, crafted.Length, "crafted stat count");
        Equal("fire-damage", crafted[0].Name, "crafted 0");
        Equal(10d, crafted[0].Value, "two cores, quantity counted");
        Equal(10d, crafted[1].Value, "magic 8 + 2");
        Equal(0, RecipeRules.CraftedStats(temper, new[] { new SlotOffer("wand", ItemIds.FlameWand, 1, 3), cores }).Length - 1, "no combine: output stats only");
    }

    private static void CheckLoot()
    {
        // Determinism: the same seed gives the same drops.
        var a = new List<LootDrop>();
        var b = new List<LootDrop>();
        LootRoller.Roll(LootTables.Imp, new Random(1234), a);
        LootRoller.Roll(LootTables.Imp, new Random(1234), b);
        Equal(a.Count, b.Count, "seeded rolls agree in count");
        for (var i = 0; i < a.Count; i++) Check(a[i].Id == b[i].Id && a[i].Quantity == b[i].Quantity, "seeded rolls agree");

        // Independence: over many Imp kills, Fire I (35%) and Fire Wood (15%) each match their
        // chance, and they co-occur at the product of the two — the single-roll bug would make
        // every Fire Wood drop come with a Fire I.
        const int kills = 200000;
        var random = new Random(42);
        var drops = new List<LootDrop>();
        int fire = 0, wood = 0, both = 0, crystals = 0, minQ = int.MaxValue, maxQ = 0;
        for (var k = 0; k < kills; k++)
        {
            drops.Clear();
            LootRoller.Roll(LootTables.Imp, random, drops);
            bool f = false, w = false;
            foreach (var drop in drops)
            {
                if (drop.Id == ItemIds.FireI) f = true;
                if (drop.Id == ItemIds.FireWood) w = true;
                if (drop.Kind == LootDropKind.Currency)
                {
                    crystals++;
                    minQ = Math.Min(minQ, drop.Quantity);
                    maxQ = Math.Max(maxQ, drop.Quantity);
                }
            }
            if (f) fire++;
            if (w) wood++;
            if (f && w) both++;
        }
        Near(0.35, (double)fire / kills, "Fire I rate");
        Near(0.15, (double)wood / kills, "Fire Wood rate");
        Near(0.35 * 0.15, (double)both / kills, "independent: P(both) = P(a)P(b)");
        Near(0.70, (double)crystals / kills, "crystal rate");
        Equal(1, minQ, "range min reached");
        Equal(3, maxQ, "range max reached, inclusive");

        // Nested tables: the Archivist always drops 3 Static I, the seal, crystals in range, and
        // the nested augment table's Ink Ribbon (rolled, never returned as a table).
        drops.Clear();
        LootRoller.Roll(LootTables.StaticArchivist, new Random(7), drops);
        Equal(4, drops.Count, "archivist drops");
        Equal(ItemIds.StaticI, drops[0].Id, "entry order kept");
        Equal(3, drops[0].Quantity, "fixed quantity");
        Equal(ItemIds.InkRibbon, drops[2].Id, "nested table rolled in place");
        Check(drops[3].Kind == LootDropKind.Currency && drops[3].Quantity >= 120 && drops[3].Quantity <= 160, "boss crystals");
        foreach (var drop in drops) Check(drop.Kind != LootDropKind.Table, "tables are never returned");

        // Guaranteed entries draw no randomness, so they do not shift other entries' outcomes.
        var r1 = new Random(99);
        var r2 = new Random(99);
        var guaranteedOnly = new List<LootDrop>();
        LootRoller.Roll(LootTables.LibraryAugments, r1, guaranteedOnly);
        Equal(r2.NextDouble(), r1.NextDouble(), "a guaranteed fixed-quantity roll consumes no draws");

        // Magic find hook: a multiplier of 0 drops only what is guaranteed; a large one caps at 1.
        drops.Clear();
        LootRoller.Roll(LootTables.Imp, new Random(5), drops, 0d);
        Equal(0, drops.Count, "multiplier 0 on an all-chance table");
        drops.Clear();
        LootRoller.Roll(LootTables.Imp, new Random(5), drops, 100d);
        Equal(4, drops.Count, "multiplier caps every chance at 1");
        var threw = false;
        try { LootRoller.Roll(LootTables.Imp, new Random(5), drops, double.NaN); } catch (ArgumentOutOfRangeException) { threw = true; }
        Check(threw, "NaN multiplier refused");
    }

    private static void Near(double expected, double actual, string what) =>
        Check(Math.Abs(expected - actual) < 0.005, what + ": expected ~" + expected + ", got " + actual);
}
