import React, { useState, useEffect } from 'react';
import { ReactFlow, Background, Controls, useNodesState, useEdgesState } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import SimulationController from './SimulationController';
import axios from 'axios';

export default function SettlrSolver() {
    const [nodes, setNodes, onNodesChange] = useNodesState([]);
    const [edges, setEdges, onEdgesChange] = useEdgesState([]);
    const [simulationState, setSimulationState] = useState('IDLE'); // IDLE, KNOT, RESOLVED

    const triggerDeadlock = async (transactions) => {
        try {
            const res = await axios.post('http://localhost:4000/api/simulation/simulate-deadlock', { transactions });
            
            // Map dark mode aesthetics to the nodes!
            const styledNodes = res.data.graph.nodes.map(n => ({
                ...n,
                style: { 
                    background: 'var(--color-parchment)', 
                    color: 'var(--color-navy)', 
                    border: '1px solid var(--color-navy)', 
                    borderRadius: '0', 
                    fontFamily: 'monospace', 
                    fontWeight: 'bold',
                    boxShadow: '4px 4px 0 rgba(197,160,89,1)' // Gold drop shadow
                }
            }));

            // Map edges with animated styling
            const styledEdges = res.data.graph.edges.map(e => ({
                ...e,
                style: { stroke: 'var(--color-navy)', strokeWidth: 2 },
                animated: true
            }));

            // Log the 'Knot' Matrix to the browser console for Viva Validation
            console.log("=== Edge Matrix: BEFORE SIMPLIFICATION (THE KNOT) ===");
            console.table(styledEdges.map(e => ({ Source: e.source, Target: e.target, Amount: e.label })));

            setNodes(styledNodes);
            setEdges(styledEdges);
            setSimulationState('KNOT');
        } catch (err) {
            console.error(err);
            alert("Settlr Vault Error: Rollback Alert! Simulation Failed to Insert.");
        }
    };

    const resolveDeadlock = async () => {
        setSimulationState('TRANSITIONING');
        try {
            const res = await axios.get('http://localhost:4000/api/plan/1');
            
            console.log("=== Edge Matrix: AFTER SIMPLIFICATION (DBMS KNOT SOLVED) ===");
            console.table(res.data.data.map(debt => ({ Source: debt.payer_id, Target: debt.receiver_id, Amount: `₹${debt.amount}` })));

            // Extract active nodes that are still participating in debt
            const activeNodes = new Set();
            res.data.data.forEach(debt => {
                activeNodes.add(debt.payer_id.toString());
                activeNodes.add(debt.receiver_id.toString());
            });

            // Flow Preservation Logic: Dim fully settled nodes (Swarali, Omkar) to 50% opacity
            setNodes(nds => nds.map(n => ({
                ...n,
                style: {
                    ...n.style,
                    opacity: activeNodes.has(n.id) ? 1 : 0.4,
                    boxShadow: activeNodes.has(n.id) ? '4px 4px 0 rgba(197,160,89,1)' : 'none',
                    transition: 'all 0.5s ease-in-out'
                }
            })));

            // Render bold Gold paths for surviving asymmetric edges
            const remainingEdges = res.data.data.map((debt, i) => ({
                id: `res-${i}`,
                source: debt.payer_id.toString(),
                target: debt.receiver_id.toString(),
                label: `₹${debt.amount}`,
                animated: true,
                type: 'smoothstep',
                style: { stroke: '#C5A059', strokeWidth: 4 },
                labelStyle: { fill: '#C5A059', fontWeight: 700, fontSize: 14 }
            }));
            
            setEdges(remainingEdges);
            setSimulationState('RESOLVED');
        } catch(err) {
            console.error(err);
        }
    };

    const resetSimulation = async () => {
        try {
            await axios.post('http://localhost:4000/api/simulation/reset');
            setNodes([]);
            setEdges([]);
            setSimulationState('IDLE');
        } catch (err) {
            console.error('Failed to reset simulation', err);
        }
    };

    return (
        <div className="flex flex-col md:flex-row h-[70vh] border-[1px] border-navy dark:border-offwhite/30 bg-white/50 dark:bg-[#0A0D14]/80 backdrop-blur-xl shadow-none">
            <div className="w-full md:w-1/3 lg:w-1/4 border-b-[1px] md:border-b-0 md:border-r-[1px] border-navy/30 dark:border-offwhite/20 p-6 flex flex-col justify-between z-10 bg-parchment dark:bg-[#121822] overflow-y-auto">
                <SimulationController 
                    state={simulationState} 
                    onTrigger={triggerDeadlock} 
                    onResolve={resolveDeadlock} 
                    onReset={resetSimulation}
                />
            </div>
            <div className="w-full md:w-2/3 lg:w-3/4 relative h-full">
                <ReactFlow 
                    nodes={nodes} 
                    edges={edges} 
                    onNodesChange={onNodesChange}
                    onEdgesChange={onEdgesChange}
                    fitView
                    attributionPosition="bottom-right"
                >
                    <Background color="#c5a059" gap={16} size={1} />
                    <Controls className="!bg-parchment dark:!bg-obsidian !border-navy dark:!border-offwhite !rounded-none" />
                </ReactFlow>
            </div>
        </div>
    );
}
