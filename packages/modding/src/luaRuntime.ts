import * as fengari from "fengari";
import { lua, lauxlib, lualib, to_luastring } from "fengari";

export class LuaRuntime {
  private L: lua.State;
  private registeredAPIs: Map<string, any> = new Map();

  constructor() {
    this.L = lauxlib.luaL_newstate();
    lualib.luaL_openlibs(this.L);
  }

  executeScript(code: string): any {
    const status = lauxlib.luaL_dostring(this.L, to_luastring(code));

    if (status !== 0) {
      const errorMsg = lua.lua_tostring(this.L, -1);
      throw new Error(`Lua error: ${errorMsg}`);
    }

    const result = this.popValue(-1);
    lua.lua_settop(this.L, 0);
    return result;
  }

  executeFile(filePath: string): any {
    const fs = require("fs");
    const code = fs.readFileSync(filePath, "utf-8");
    return this.executeScript(code);
  }

  registerFunction(name: string, fn: (...args: any[]) => any): void {
    const luaFn = (L: lua.State) => {
      const nargs = lua.lua_gettop(L);
      const args: any[] = [];

      for (let i = 1; i <= nargs; i++) {
        args.push(this.getValue(i));
      }

      const result = fn(...args);

      if (result !== undefined && result !== null) {
        this.pushValue(result);
        return 1;
      }

      return 0;
    };

    lua.lua_pushcfunction(this.L, luaFn);
    lua.lua_setglobal(this.L, to_luastring(name));
    this.registeredAPIs.set(name, fn);
  }

  registerTable(name: string, table: Record<string, any>): void {
    lua.lua_newtable(this.L);

    for (const [key, value] of Object.entries(table)) {
      this.pushValue(value);
      lua.lua_setfield(this.L, -2, to_luastring(key));
    }

    lua.lua_setglobal(this.L, to_luastring(name));
  }

  getGlobal(name: string): any {
    lua.lua_getglobal(this.L, to_luastring(name));
    const value = this.popValue(-1);
    lua.lua_pop(this.L, 1);
    return value;
  }

  private getValue(index: number): any {
    const type = lua.lua_type(this.L, index);

    switch (type) {
      case lua.LUA_TNIL:
        return null;
      case lua.LUA_TBOOLEAN:
        return lua.lua_toboolean(this.L, index) !== 0;
      case lua.LUA_TNUMBER:
        return lua.lua_tonumber(this.L, index);
      case lua.LUA_TSTRING:
        return lua.lua_tostring(this.L, index).toString();
      case lua.LUA_TTABLE:
        return this.getTable(index);
      case lua.LUA_TFUNCTION:
        return () => {};
      default:
        return null;
    }
  }

  private getTable(index: number): Record<string, any> {
    const result: Record<string, any> = {};

    lua.lua_pushnil(this.L);
    while (lua.lua_next(this.L, index - 1 < 0 ? index : index - 1) !== 0) {
      const key = this.getValue(-2);
      const value = this.getValue(-1);
      result[String(key)] = value;
      lua.lua_pop(this.L, 1);
    }

    return result;
  }

  private pushValue(value: any): void {
    if (value === null || value === undefined) {
      lua.lua_pushnil(this.L);
    } else if (typeof value === "boolean") {
      lua.lua_pushboolean(this.L, value ? 1 : 0);
    } else if (typeof value === "number") {
      lua.lua_pushnumber(this.L, value);
    } else if (typeof value === "string") {
      lua.lua_pushstring(this.L, to_luastring(value));
    } else if (typeof value === "object") {
      if (Array.isArray(value)) {
        this.pushArray(value);
      } else {
        this.pushObject(value);
      }
    } else if (typeof value === "function") {
      lua.lua_pushcfunction(this.L, (L: lua.State) => {
        const nargs = lua.lua_gettop(L);
        const args: any[] = [];
        for (let i = 1; i <= nargs; i++) {
          args.push(this.getValue(i));
        }
        const result = value(...args);
        if (result !== undefined && result !== null) {
          this.pushValue(result);
          return 1;
        }
        return 0;
      });
    }
  }

  private pushArray(arr: any[]): void {
    lua.lua_newtable(this.L);
    for (let i = 0; i < arr.length; i++) {
      this.pushValue(arr[i]);
      lua.lua_rawseti(this.L, -2, i + 1);
    }
  }

  private pushObject(obj: Record<string, any>): void {
    lua.lua_newtable(this.L);
    for (const [key, value] of Object.entries(obj)) {
      this.pushValue(value);
      lua.lua_setfield(this.L, -2, to_luastring(key));
    }
  }

  private popValue(index: number): any {
    const value = this.getValue(index);
    return value;
  }

  getState(): lua.State {
    return this.L;
  }

  dispose(): void {
    lua.lua_close(this.L);
    this.registeredAPIs.clear();
  }
}
