// relógio deslocado, só para a bateria de testes
import vm from 'node:vm'
import { syncBuiltinESMExports } from 'node:module'
const Real = globalThis.Date, salto = Date.parse('2027-01-01T04:30:00Z') - Real.now(), agora = () => Real.now() + salto
const Data = globalThis.Date = new Proxy(Real, { construct: (T, a, N) => Reflect.construct(T, a.length ? a : [agora()], N), apply: () => new Real(agora()).toString(), get: (T, k) => (k === 'now' ? agora : Reflect.get(T, k)) })
const comData = (c) => { try { if (c && typeof c === 'object' && !vm.isContext(c) && !Object.hasOwn(c, 'Date')) c.Date = Data } catch { /* contexto congelado: fica o relógio de verdade */ } return c }
const { runInNewContext, createContext } = vm, porScript = vm.Script.prototype.runInNewContext
vm.runInNewContext = (codigo, contexto = {}, opcoes) => runInNewContext(codigo, comData(contexto), opcoes)
vm.createContext = (contexto = {}, opcoes) => createContext(comData(contexto), opcoes)
vm.Script.prototype.runInNewContext = function (contexto = {}, opcoes) { return porScript.call(this, comData(contexto), opcoes) }
syncBuiltinESMExports()
