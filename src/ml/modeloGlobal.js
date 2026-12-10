// =====================================================================
// Modelo único (singleton) que usa el chat del juego.
// Se entrena UNA vez al cargar la app con TODO el dataset
// (la evaluación honesta con train/test vive en el Laboratorio de IA).
// =====================================================================

import dataset from '../data/dataset.json'
import { entrenarClasificador } from './clasificador.js'

export const DATASET = dataset
export const modelo = entrenarClasificador(dataset.ejemplos)
