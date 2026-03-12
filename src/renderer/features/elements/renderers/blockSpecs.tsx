import { createReactBlockSpec } from "@blocknote/react";
import React, { useState, useEffect } from 'react';
import { RSSRenderer, WeatherRenderer, ClockRenderer, TimerRenderer, CustomElementRenderer } from './index';

export const TimerBlock = createReactBlockSpec(
  {
    type: "timer",
    propSchema: {
      duration: { default: "300" },
      isConfigured: { default: "false" },
      label: { default: "Timer" },
      alignment: { default: "center" }
    },
    content: "none",
  },
  {
    render: (props) => {
      const blockProps = props.block.props;
      const isConfigured = String(blockProps.isConfigured) === "true";
      if (!isConfigured) {
        return (
          <div className="bg-neutral-800 rounded-lg p-4 my-3 flex flex-col gap-3 border border-neutral-700 shadow-lg" contentEditable={false}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-neutral-400">Configure Timer</span>
              <select 
                className="bg-neutral-700 text-[10px] text-white px-2 py-0.5 rounded outline-none"
                value={blockProps.alignment as string}
                onChange={(e) => props.editor.updateBlock(props.block, { props: { ...blockProps, alignment: e.target.value } as any })}
              >
                <option value="left">Left</option>
                <option value="center">Center</option>
                <option value="right">Right</option>
              </select>
            </div>
            <div className="flex gap-2">
              <input 
                type="number" 
                className="bg-neutral-700 text-white px-2 py-1 rounded flex-1 focus:outline-none"
                placeholder="Duration in seconds"
                onChange={(e) => {
                  props.editor.updateBlock(props.block, {
                    props: { ...blockProps, duration: e.target.value } as any
                  })
                }}
                value={blockProps.duration as string}
              />
              <button 
                className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-1 rounded font-medium transition-colors"
                onClick={() => {
                  props.editor.updateBlock(props.block, { props: { ...blockProps, isConfigured: "true" } as any });
                }}
              >
                Save
              </button>
            </div>
          </div>
        )
      }

      const alignMap: any = {
        left: 'justify-start',
        center: 'justify-center',
        right: 'justify-end'
      };

      return (
        <div className={`group relative flex ${alignMap[blockProps.alignment as string] || 'justify-center'} w-full my-4`} contentEditable={false}>
          <div className="relative">
            <button 
              className="absolute top-0 right-0 z-10 opacity-0 group-hover:opacity-100 bg-neutral-900/80 border border-neutral-700 text-neutral-400 hover:text-white px-2 py-1 rounded text-[10px] transition-all translate-x-full ml-2"
              onClick={() => props.editor.updateBlock(props.block, { props: { ...blockProps, isConfigured: "false" } as any })}
            >
              Edit
            </button>
            <TimerRenderer id={props.block.id} type={props.block.type} properties={{ ...blockProps, duration: parseInt(blockProps.duration as string) || 300 } as any} />
          </div>
        </div>
      )
    },
  }
);

export const ClockBlock = createReactBlockSpec(
  {
    type: "clock",
    propSchema: {
      timezone: { default: "local" },
      format: { default: "12h" },
      showDate: { default: "true" },
      isConfigured: { default: "false" },
      alignment: { default: "center" }
    },
    content: "none",
  },
  {
    render: (props) => {
      const blockProps = props.block.props;
      const isConfigured = String(blockProps.isConfigured) === "true";
      if (!isConfigured) {
        return (
          <div className="bg-neutral-800 rounded-lg p-4 my-3 flex flex-col gap-3 border border-neutral-700 shadow-lg" contentEditable={false}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-neutral-400">Configure Clock</span>
              <select 
                className="bg-neutral-700 text-[10px] text-white px-2 py-0.5 rounded outline-none"
                value={blockProps.alignment as string}
                onChange={(e) => props.editor.updateBlock(props.block, { props: { ...blockProps, alignment: e.target.value } as any })}
              >
                <option value="left">Left</option>
                <option value="center">Center</option>
                <option value="right">Right</option>
              </select>
            </div>
            <div className="flex gap-2">
              <input 
                type="text" 
                className="bg-neutral-700 text-white px-2 py-1 rounded flex-1 focus:outline-none"
                placeholder="Timezone (e.g. local, UTC)"
                onChange={(e) => {
                  props.editor.updateBlock(props.block, {
                    props: { ...blockProps, timezone: e.target.value } as any
                  })
                }}
                value={blockProps.timezone as string}
              />
              <button 
                className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-1 rounded font-medium transition-colors"
                onClick={() => props.editor.updateBlock(props.block, { props: { ...blockProps, isConfigured: "true" } as any })}
              >
                Save
              </button>
            </div>
          </div>
        )
      }
      const alignMap: any = {
        left: 'justify-start',
        center: 'justify-center',
        right: 'justify-end'
      };
      return (
        <div className={`group relative flex ${alignMap[blockProps.alignment as string] || 'justify-center'} w-full my-4`} contentEditable={false}>
          <div className="relative">
            <button 
              className="absolute top-0 right-0 z-10 opacity-0 group-hover:opacity-100 bg-neutral-900/80 border border-neutral-700 text-neutral-400 hover:text-white px-2 py-1 rounded text-[10px] transition-all translate-x-full ml-2"
              onClick={() => props.editor.updateBlock(props.block, { props: { ...blockProps, isConfigured: "false" } as any })}
            >
              Edit
            </button>
            <ClockRenderer id={props.block.id} type={props.block.type} properties={{ ...blockProps, showDate: blockProps.showDate === "true" } as any} />
          </div>
        </div>
      )
    },
  }
);

export const WeatherBlock = createReactBlockSpec(
  {
    type: "weather",
    propSchema: {
      location: { default: "" },
      unit: { default: "celsius" },
      isConfigured: { default: "false" },
      alignment: { default: "center" }
    },
    content: "none",
  },
  {
    render: (props) => {
      const blockProps = props.block.props;
      const isConfigured = String(blockProps.isConfigured) === "true";
      if (!isConfigured) {
        return (
          <div className="bg-neutral-800 rounded-lg p-4 my-3 flex flex-col gap-3 border border-neutral-700 shadow-lg" contentEditable={false}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-neutral-400">Configure Weather</span>
              <select 
                className="bg-neutral-700 text-[10px] text-white px-2 py-0.5 rounded outline-none"
                value={blockProps.alignment as string}
                onChange={(e) => props.editor.updateBlock(props.block, { props: { ...blockProps, alignment: e.target.value } as any })}
              >
                <option value="left">Left</option>
                <option value="center">Center</option>
                <option value="right">Right</option>
              </select>
            </div>
            <div className="flex gap-2">
              <input 
                type="text" 
                className="bg-neutral-700 text-white px-2 py-1 rounded flex-1 focus:outline-none"
                placeholder="City, Country"
                onChange={(e) => {
                  props.editor.updateBlock(props.block, {
                    props: { ...blockProps, location: e.target.value } as any
                  })
                }}
                value={blockProps.location as string}
              />
              <button 
                className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-1 rounded font-medium transition-colors"
                onClick={() => props.editor.updateBlock(props.block, { props: { ...blockProps, isConfigured: "true" } as any })}
              >
                Save
              </button>
            </div>
          </div>
        )
      }
      const alignMap: any = {
        left: 'justify-start',
        center: 'justify-center',
        right: 'justify-end'
      };
      return (
        <div className={`group relative flex ${alignMap[blockProps.alignment as string] || 'justify-center'} w-full my-4`} contentEditable={false}>
          <div className="relative">
            <button 
              className="absolute top-0 right-0 z-10 opacity-0 group-hover:opacity-100 bg-neutral-900/80 border border-neutral-700 text-neutral-400 hover:text-white px-2 py-1 rounded text-[10px] transition-all translate-x-full ml-2"
              onClick={() => props.editor.updateBlock(props.block, { props: { ...blockProps, isConfigured: "false" } as any })}
            >
              Edit
            </button>
            <WeatherRenderer id={props.block.id} type={props.block.type} properties={blockProps as any} />
          </div>
        </div>
      )
    },
  }
);

export const RSSBlock = createReactBlockSpec(
  {
    type: "rss",
    propSchema: {
      url: { default: "" },
      title: { default: "RSS Feed" },
      maxItems: { default: "5" },
      isConfigured: { default: "false" },
      alignment: { default: "center" }
    },
    content: "none",
  },
  {
    render: (props) => {
      const blockProps = props.block.props;
      const isConfigured = String(blockProps.isConfigured) === "true";
      if (!isConfigured) {
        return (
          <div className="bg-neutral-800 rounded-lg p-4 my-3 flex flex-col gap-3 border border-neutral-700 shadow-lg" contentEditable={false}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-neutral-400">Configure RSS Feed</span>
              <select 
                className="bg-neutral-700 text-[10px] text-white px-2 py-0.5 rounded outline-none"
                value={blockProps.alignment as string}
                onChange={(e) => props.editor.updateBlock(props.block, { props: { ...blockProps, alignment: e.target.value } as any })}
              >
                <option value="left">Left</option>
                <option value="center">Center</option>
                <option value="right">Right</option>
              </select>
            </div>
            <div className="flex gap-2">
              <input 
                type="text" 
                className="bg-neutral-700 text-white px-2 py-1 rounded flex-1 focus:outline-none"
                placeholder="RSS Feed URL"
                onChange={(e) => {
                  props.editor.updateBlock(props.block, {
                    props: { ...blockProps, url: e.target.value } as any
                  })
                }}
                value={blockProps.url as string}
              />
              <button 
                className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-1 rounded font-medium transition-colors w-max"
                onClick={() => props.editor.updateBlock(props.block, { props: { ...blockProps, isConfigured: "true" } as any })}
              >
                Save
              </button>
            </div>
          </div>
        )
      }
      const alignMap: any = {
        left: 'justify-start',
        center: 'justify-center',
        right: 'justify-end'
      };
      return (
        <div className={`group relative flex ${alignMap[blockProps.alignment as string] || 'justify-center'} w-full my-4`} contentEditable={false}>
          <div className="relative">
            <button 
              className="absolute top-0 right-0 z-10 opacity-0 group-hover:opacity-100 bg-neutral-900/80 border border-neutral-700 text-neutral-400 hover:text-white px-2 py-1 rounded text-[10px] transition-all translate-x-full ml-2"
              onClick={() => props.editor.updateBlock(props.block, { props: { ...blockProps, isConfigured: "false" } as any })}
            >
              Edit
            </button>
            <RSSRenderer id={props.block.id} type={props.block.type} properties={{ ...blockProps, maxItems: parseInt(blockProps.maxItems as string) || 5 } as any} />
          </div>
        </div>
      )
    },
  }
);

export const CustomElementBlock = createReactBlockSpec(
  {
    type: "custom_element",
    propSchema: {
      code: { default: "" },
      propsData: { default: "{}" },
      isConfigured: { default: "false" },
      width: { default: "100%" },
      alignment: { default: "center" }
    },
    content: "none",
  },
  {
    render: (props) => {
      const blockProps = props.block.props;
      const isConfigured = String(blockProps.isConfigured) === "true";
      
      if (!isConfigured) {
        return (
          <div className="bg-neutral-800 rounded-lg p-6 my-3 flex flex-col gap-4 border border-neutral-700 shadow-2xl w-full" contentEditable={false}>
            <div className="flex items-center justify-between border-b border-neutral-700 pb-2">
              <span className="text-xs font-bold text-neutral-400 uppercase tracking-wider font-inter">Custom Element Developer</span>
              <div className="flex gap-3">
                 <div className="flex flex-col gap-1">
                   <label className="text-[9px] text-neutral-500 uppercase font-bold">Alignment</label>
                   <select 
                     className="bg-neutral-900 text-[10px] text-white px-2 py-1 rounded border border-neutral-700 focus:border-blue-500 outline-none"
                     value={blockProps.alignment as string}
                     onChange={(e) => props.editor.updateBlock(props.block, { props: { ...blockProps, alignment: e.target.value } as any })}
                   >
                     <option value="left">Left</option>
                     <option value="center">Center</option>
                     <option value="right">Right</option>
                   </select>
                 </div>
                 <div className="flex flex-col gap-1">
                   <label className="text-[9px] text-neutral-500 uppercase font-bold">Width</label>
                   <input 
                     className="bg-neutral-900 text-[10px] text-white px-2 py-1 rounded border border-neutral-700 focus:border-blue-500 outline-none w-24"
                     placeholder="e.g. 100%, 400px"
                     value={blockProps.width as string}
                     onChange={(e) => props.editor.updateBlock(props.block, { props: { ...blockProps, width: e.target.value } as any })}
                   />
                 </div>
              </div>
            </div>
            <textarea 
              className="bg-neutral-900 text-green-400 px-4 py-3 rounded min-h-[400px] font-mono text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 resize-y border border-neutral-700 w-full"
              placeholder="React component code..."
              onChange={(e) => {
                props.editor.updateBlock(props.block, {
                  props: { ...blockProps, code: e.target.value } as any
                })
              }}
              value={blockProps.code as string}
            />
            <div className="flex gap-3 justify-end items-center">
              <span className="text-[10px] text-neutral-500 italic">Changes are saved automatically</span>
              <button 
                className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-2 rounded-md font-bold transition-all text-sm shadow-lg active:scale-95 flex items-center gap-2"
                onClick={() => {
                  props.editor.updateBlock(props.block, { 
                    props: { ...blockProps, isConfigured: "true" } as any 
                  });
                }}
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
                Resolve & Render
              </button>
            </div>
          </div>
        )
      }
      
      let parsedProps = {};
      try {
        parsedProps = JSON.parse(blockProps.propsData as string);
      } catch (e) {}
      
      const alignMap: any = {
        left: 'justify-start',
        center: 'justify-center',
        right: 'justify-end'
      };

      return (
        <div className={`group relative flex ${alignMap[blockProps.alignment as string] || 'justify-center'} w-full my-6`} contentEditable={false}>
          <div 
            style={{ width: (blockProps.width as string) || '100%', maxWidth: '100%' }}
            className="relative"
          >
            <button 
              className="absolute -top-10 right-0 z-10 opacity-0 group-hover:opacity-100 bg-neutral-900/95 hover:bg-neutral-800 border border-neutral-700 text-neutral-400 hover:text-white px-3 py-1.5 rounded-md text-[11px] transition-all flex items-center gap-2 shadow-2xl backdrop-blur-sm"
              onClick={() => props.editor.updateBlock(props.block, { props: { ...blockProps, isConfigured: "false" } as any })}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
              Edit Implementation
            </button>
            <CustomElementRenderer id={props.block.id} type={props.block.type} properties={{ code: blockProps.code as string, props: parsedProps }} />
          </div>
        </div>
      )
    },
  }
);
