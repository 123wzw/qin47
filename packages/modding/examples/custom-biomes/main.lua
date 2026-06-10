-- 示例生物群系 Mod
-- 此 Mod 添加了一些自定义生物群系

-- 注册自定义生物群系
biomes = {
    {
        id = "volcanic_wasteland",
        name = "Volcanic Wasteland",
        minHeight = 0.5,
        maxHeight = 0.9,
        minMoisture = 0,
        maxMoisture = 0.3,
        color = { r = 0.4, g = 0.25, b = 0.2 },
        properties = {
            temperature = 0.9,
            hasLava = true
        }
    },
    {
        id = "crystal_forest",
        name = "Crystal Forest",
        minHeight = 0.4,
        maxHeight = 0.6,
        minMoisture = 0.5,
        maxMoisture = 0.9,
        color = { r = 0.6, g = 0.8, b = 0.9 },
        properties = {
            temperature = 0.4,
            hasCrystals = true
        }
    },
    {
        id = "floating_islands",
        name = "Floating Islands",
        minHeight = 0.85,
        maxHeight = 1.0,
        minMoisture = 0.3,
        maxMoisture = 0.7,
        color = { r = 0.9, g = 0.95, b = 1.0 },
        properties = {
            temperature = 0.3,
            floating = true
        }
    }
}

-- 注册自定义噪声层（可选）
noiseLayers = {
    {
        type = "worley",
        frequency = 0.01,
        amplitude = 0.3,
        octaves = 2,
        persistence = 0.5,
        lacunarity = 2.0,
        weight = 0.5
    }
}

-- 初始化函数（可选）
function onLoad()
    terrain.log("示例生物群系 Mod 已加载！")
    terrain.log("添加了 " .. #biomes .. " 个自定义生物群系")
end

-- 自定义高度修改器（可选）
function modifyHeight(x, z, baseHeight)
    -- 可以在这里添加自定义的高度修改逻辑
    return baseHeight
end

onLoad()
